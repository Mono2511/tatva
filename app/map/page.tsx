"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin,
  Search,
  Navigation,
  Info,
  Loader2,
  Crosshair,
} from "lucide-react";
import { toast } from "react-toastify";
import { db, auth } from "@/lib/firebase";
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  arrayUnion,
  Timestamp,
} from "firebase/firestore";
import { onAuthStateChanged, User } from "firebase/auth";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";

const YieldMap = dynamic(() => import("@/components/YieldMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex flex-col items-center justify-center bg-zinc-900/50 backdrop-blur-sm">
      <Loader2 className="w-10 h-10 animate-spin text-green-500 mb-4" />
      <p className="text-white/60 text-sm font-medium">Loading Map...</p>
    </div>
  ),
});

interface ProductionLocation {
  lat: number;
  lng: number;
  city: string;
  state: string;
}

const CROPS = [
  "Apple",
  "Arecanut",
  "Banana",
  "Barley",
  "Bajra",
  "Black Pepper",
  "Brinjal",
  "Cabbage",
  "Cardamom",
  "Cauliflower",
  "Chilli",
  "Coconut",
  "Coffee",
  "Cotton",
  "Ginger",
  "Groundnut",
  "Jowar",
  "Jute",
  "Linseed",
  "Maize",
  "Mango",
  "Mustard",
  "Onion",
  "Orange",
  "Potato",
  "Pulses",
  "Ragi",
  "Rice",
  "Rubber",
  "Sesame",
  "Soybean",
  "Sugarcane",
  "Sunflower",
  "Tea",
  "Tomato",
  "Turmeric",
  "Wheat",
];

export default function MappingPage() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [selectedCrop, setSelectedCrop] = useState("");
  const [loading, setLoading] = useState(false);
  const [locations, setLocations] = useState<ProductionLocation[]>([]);
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [focusedLocation, setFocusedLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [locationError, setLocationError] = useState("");
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        setIsAuthLoading(false);
      } else {
        router.push("/auth");
      }
    });

    // Get initial user location
    getUserLocation();

    return () => unsubscribe();
  }, [router]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.play().catch((error) => {
        console.error("Video autoplay was prevented:", error);
      });
    }
  }, []);

  const getUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.error("Error getting location:", error);
          setLocationError("Unable to get your location.");
        },
      );
    } else {
      setLocationError("Geolocation is not supported by your browser");
    }
  };

  const handleProceed = async () => {
    if (!selectedCrop) {
      alert("Please select a crop first");
      return;
    }

    if (!user) {
      toast.error("You must be logged in to use this feature");
      router.push("/auth");
      return;
    }

    setLoading(true);
    setLocations([]);
    setFocusedLocation(null);

    try {
      // 1. Check Global Firestore Cache First (BEFORE Rate Limit)
      const normalizedCrop = selectedCrop.toLowerCase().trim();
      const cacheRef = doc(db, "crop_production_cache", normalizedCrop);

      try {
        const cacheSnap = await getDoc(cacheRef);
        if (cacheSnap.exists()) {
          console.log(
            `[Global Cache Hit] Serving locations for ${selectedCrop} from database`,
          );
          const cachedLocations = cacheSnap.data().locations;
          setLocations(cachedLocations);
          setLoading(false);
          toast.success(`Found production areas for ${selectedCrop}`);
          return;
        }
      } catch (cacheError) {
        console.error("Cache lookup error:", cacheError);
        // Continue to Rate Limit Check if cache lookup fails
      }

      // 2. Cache Miss - Check User's Rate Limit (3 requests per week)
      const usageRef = doc(db, "user_usage", user.uid);
      const usageSnap = await getDoc(usageRef);
      const now = Date.now();
      const oneWeekAgo = now - 7 * 24 * 60 * 60 * 1000;

      if (usageSnap.exists()) {
        const usageData = usageSnap.data();
        const requests: Timestamp[] = usageData.yieldMapRequests || [];
        const recentRequests = requests.filter(
          (ts) => ts.toMillis() > oneWeekAgo,
        );

        if (recentRequests.length >= 3) {
          toast.error(
            "Weekly limit reached (3 requests per week). Please try again later.",
          );
          setLoading(false);
          return;
        }
      }

      // 3. Quota Available & Cache Miss - Call AI API
      console.log(
        `[Cache Miss] Fetching fresh locations for ${selectedCrop} via API`,
      );
      const response = await fetch("/api/map-yield", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          crop: selectedCrop,
          userId: user.uid,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `API error: ${response.status}`);
      }

      const data: ProductionLocation[] = await response.json();

      if (!Array.isArray(data) || data.length === 0) {
        alert("No production data found for this crop");
        setLoading(false);
        return;
      }

      setLocations(data);

      // 4. Save to Global Firestore Cache for future use
      try {
        await setDoc(cacheRef, {
          crop: normalizedCrop,
          displayName: selectedCrop,
          locations: data,
          updatedAt: serverTimestamp(),
        });
        console.log(
          `[Global Cache Save] Saved locations for ${selectedCrop} to shared database`,
        );
      } catch (saveError) {
        console.error("Failed to save to global cache:", saveError);
      }

      // 5. Record Usage (Only for Paid/Fresh API requests)
      try {
        await setDoc(
          usageRef,
          {
            yieldMapRequests: arrayUnion(serverTimestamp()),
          },
          { merge: true },
        );
        console.log(`[Usage Recorded] request logged for user ${user.uid}`);
      } catch (usageError) {
        console.error("Failed to record usage:", usageError);
      }

      toast.success(`Found production areas for ${selectedCrop}`);
    } catch (error: any) {
      console.error("Processing Error:", error);
      toast.error(
        error.message || "Could not load production data. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRecenterUser = () => {
    if (userLocation) {
      setFocusedLocation({ lat: userLocation.lat, lng: userLocation.lng });
    } else {
      getUserLocation();
    }
  };

  return (
    <div className="min-h-screen bg-transparent text-white pt-24 pb-12 px-6 overflow-hidden relative">
      <video
        ref={videoRef}
        autoPlay
        muted
        loop
        playsInline
        className="fixed inset-0 w-full h-full object-cover opacity-60 pointer-events-none z-0"
      >
        <source src="/bgvideo.mp4" type="video/mp4" />
      </video>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-10 relative z-10">
        {/* Sidebar Controls */}
        <div className="lg:col-span-1 space-y-8">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-green-400 to-emerald-600 bg-clip-text text-transparent">
              Yield Mapping
            </h1>
            <p className="text-white/60 leading-relaxed">
              Visualize major production regions across India for your selected
              crop.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl space-y-6"
          >
            <div className="space-y-2">
              <label className="text-sm font-medium text-white/50">
                Choose a Crop
              </label>
              <div className="relative">
                <select
                  value={selectedCrop}
                  onChange={(e) => setSelectedCrop(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 rounded-2xl px-5 py-4 focus:outline-none focus:ring-2 focus:ring-green-500/50 appearance-none text-white cursor-pointer transition-all hover:bg-white/20"
                >
                  <option value="" className="bg-zinc-900">
                    Select a crop...
                  </option>
                  {CROPS.map((crop) => (
                    <option key={crop} value={crop} className="bg-zinc-900">
                      {crop}
                    </option>
                  ))}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                  <Search className="w-5 h-5 text-white/40" />
                </div>
              </div>
            </div>

            <button
              onClick={handleProceed}
              disabled={loading || !selectedCrop}
              className={`w-full py-4 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all duration-300 ${
                loading || !selectedCrop
                  ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                  : "bg-green-600 hover:bg-green-500 text-white shadow-[0_10px_20px_-10px_rgba(34,197,94,0.5)] active:scale-[0.98]"
              }`}
            >
              {loading ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : (
                <>
                  <Navigation className="w-5 h-5" />
                  Find Production Areas
                </>
              )}
            </button>

            {userLocation && (
              <button
                onClick={handleRecenterUser}
                className="w-full py-3 rounded-2xl font-medium flex items-center justify-center gap-2 bg-blue-500/10 border border-blue-500/20 text-blue-400 hover:bg-blue-500/20 transition-all"
              >
                <Crosshair className="w-4 h-4" />
                Return to My Location
              </button>
            )}

            {locationError && (
              <div className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
                {locationError}
              </div>
            )}
          </motion.div>

          {/* Results List */}
          <AnimatePresence>
            {locations.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-4"
              >
                <h2 className="text-xl font-bold text-white/80 px-2">
                  Major Regions
                </h2>
                <div className="flex flex-wrap gap-2 pr-2 overflow-y-auto max-h-[300px] custom-scrollbar">
                  {locations.map((loc, idx) => (
                    <motion.button
                      key={idx}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: idx * 0.05 }}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() =>
                        setFocusedLocation({ lat: loc.lat, lng: loc.lng })
                      }
                      className="px-4 py-2 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-sm font-medium hover:bg-green-500/20 transition-all flex items-center gap-2"
                    >
                      <MapPin className="w-3 h-3" />
                      {loc.city}
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Map Container */}
        <div className="lg:col-span-2 relative">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full h-[600px] lg:h-[calc(100vh-200px)] rounded-[2.5rem] overflow-hidden border border-white/10 shadow-2xl relative z-50 bg-black/40"
          >
            <YieldMap
              locations={locations}
              userLocation={userLocation}
              selectedCrop={selectedCrop}
              focusedLocation={focusedLocation}
            />

            {/* Loading Production Data */}
            {loading && (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center z-[1000]">
                <div className="relative">
                  <div className="w-24 h-24 rounded-full border-t-4 border-green-500 animate-spin" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-16 h-16 rounded-full border-b-4 border-emerald-400 animate-spin-reverse" />
                  </div>
                </div>
                <p className="mt-8 text-lg font-medium text-white/80 animate-pulse italic">
                  AI is gathering production data...
                </p>
              </div>
            )}
          </motion.div>
        </div>
      </div>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.2);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.3);
        }
        @keyframes spin-reverse {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(-360deg);
          }
        }
        .animate-spin-reverse {
          animation: spin-reverse 1.5s linear infinite;
        }
      `}</style>
    </div>
  );
}
