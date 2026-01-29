"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { useRouter, useParams } from "next/navigation";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  orderBy,
} from "firebase/firestore";
import Link from "next/link";
import {
  ArrowLeft,
  Leaf,
  MapPin,
  Building,
  Ruler,
  Tractor,
  Sprout,
  Home,
  Calendar,
  FileWarning,
  Activity,
  Loader2,
} from "lucide-react";
import { motion } from "framer-motion";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import SoilPlots from "@/components/SoilPlots";
import dynamic from "next/dynamic";

const LocationPicker = dynamic(() => import("@/components/LocationPicker"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[400px] bg-white/5 rounded-2xl flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-green-500" />
    </div>
  ),
});

export default function PropertyDetailPage() {
  const [user, setUser] = useState<User | null>(null);
  const [property, setProperty] = useState<any>(null);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const params = useParams();
  const { id } = params;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        router.push("/auth");
      } else {
        setUser(currentUser);
        if (id) {
          await fetchProperty(id as string);
        }
      }
    });
    return () => unsubscribe();
  }, [router, id]);

  const fetchProperty = async (propertyId: string) => {
    try {
      const docRef = doc(db, "properties", propertyId);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        setProperty({ id: docSnap.id, ...docSnap.data() });

        // Fetch Incidents for this property
        try {
          // Note: If using orderBy with where on different fields, Firestore requires an index.
          // For now, let's try without orderBy to ensure we get data, or strictly ensure index exists.
          // Or sorting client-side if dataset is small.
          const q = query(
            collection(db, "incidents"),
            where("propertyId", "==", propertyId),
            // orderBy("createdAt", "desc") // Commented out to test if index is missing
          );
          const incidentSnapshot = await getDocs(q);
          const incidentsData = incidentSnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }));
          console.log("Fetched Incidents:", incidentsData); // User verification log

          // Client-side sort as fallback
          incidentsData.sort(
            (a: any, b: any) =>
              (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0),
          );

          setIncidents(incidentsData);
        } catch (err) {
          console.error("Error fetching incidents:", err);
        }
      } else {
        console.log("No such document!");
        router.push("/dashboard");
      }
    } catch (error) {
      console.error("Error fetching property:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-green-500 animate-spin" />
      </div>
    );
  }

  if (!property) return null;

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-black text-white selection:bg-green-100 selection:text-green-900 overflow-x-hidden">
      {/* Background Video */}
      <div className="fixed inset-0 z-0">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover opacity-60"
        >
          <source src="/bgvideo.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/60" />
      </div>

      {/* Background Decor */}
      <div className="fixed inset-0 w-full h-full pointer-events-none z-0 mix-blend-overlay">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.1 }}
          transition={{ duration: 2 }}
          className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] bg-green-500 rounded-full blur-[100px]"
        />
      </div>

      <div className="relative z-10 w-full min-h-screen p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto flex flex-col justify-center">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-white/40 hover:text-white transition-colors mb-4 text-sm w-fit shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="bg-black/40 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 shadow-2xl flex flex-col"
        >
          {/* Header */}
          <div className="mb-6 shrink-0 flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-mono uppercase tracking-wider">
                  {property.type}
                </span>
                <span className="text-white/40 text-sm font-mono">
                  ID: {property.propertyNumber || property.id}
                </span>
              </div>
              <h1 className="text-3xl font-bold text-white mb-1">
                {property.name}
              </h1>
              <div className="flex items-center gap-2 text-white/60 text-sm">
                <MapPin className="w-3 h-3" />
                <span>
                  {property.city}, {property.state} - {property.pincode}
                </span>
              </div>
            </div>

            <Link href="/report">
              <button className="text-xs bg-red-600/20 hover:bg-red-600/40 text-red-400 font-bold py-2 px-4 rounded-lg transition-colors border border-red-500/20 flex items-center gap-2">
                <FileWarning className="w-4 h-4" /> REPORT ISSUE
              </button>
            </Link>
          </div>

          {/* Main Interface: Tabs */}
          <Tabs defaultValue="details" className="w-full">
            <div className="flex justify-center mb-8">
              <TabsList className="bg-white/5 border border-white/10 p-1 flex w-full max-w-md h-12 rounded-2xl">
                <TabsTrigger
                  value="details"
                  className="flex-1 rounded-xl data-[state=active]:bg-green-500 data-[state=active]:text-black text-white/40 transition-all font-bold uppercase tracking-wider text-xs"
                >
                  <Home className="w-4 h-4 mr-2" />
                  Details
                </TabsTrigger>
                <TabsTrigger
                  value="map"
                  className="flex-1 rounded-xl data-[state=active]:bg-green-500 data-[state=active]:text-black text-white/40 transition-all font-bold uppercase tracking-wider text-xs"
                >
                  <MapPin className="w-4 h-4 mr-2" />
                  Map
                </TabsTrigger>
                <TabsTrigger
                  value="plots"
                  className="flex-1 rounded-xl data-[state=active]:bg-green-500 data-[state=active]:text-black text-white/40 transition-all font-bold uppercase tracking-wider text-xs"
                >
                  <Activity className="w-4 h-4 mr-2" />
                  Soil Plots
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="details" className="mt-0 focus-visible:ring-0">
              {/* Content Grid - No internal scroll, grows with content */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                {/* Main Content (Left) */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Section: Addresses */}
                  <motion.section
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white/5 border border-white/10 rounded-2xl p-5"
                  >
                    <h2 className="text-sm font-bold text-white/60 mb-4 flex items-center gap-2 uppercase tracking-wider">
                      <Home className="w-4 h-4 text-green-500" />
                      Location & Address
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-[10px] font-bold text-white/30 uppercase tracking-wider mb-1">
                          Property Address
                        </label>
                        <p className="text-white/90 leading-relaxed text-sm font-medium">
                          {property.propertyAddress}
                        </p>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-white/30 uppercase tracking-wider mb-1">
                          Owner Address
                        </label>
                        <p className="text-white/90 leading-relaxed text-sm font-medium">
                          {property.ownerAddress}
                        </p>
                      </div>
                    </div>
                  </motion.section>

                  {/* Section: Land & Soil */}
                  <motion.section
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="bg-white/5 border border-white/10 rounded-2xl p-5"
                  >
                    <h2 className="text-sm font-bold text-white/60 mb-4 flex items-center gap-2 uppercase tracking-wider">
                      <Tractor className="w-4 h-4 text-amber-500" />
                      Land Details
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-3 bg-white/5 rounded-xl border border-white/5">
                        <label className="block text-[10px] font-bold text-white/30 uppercase tracking-wider mb-1">
                          Land Type
                        </label>
                        <div className="flex items-center gap-2 text-base font-medium text-white">
                          <Building className="w-4 h-4 text-white/60" />
                          {property.type}
                        </div>
                      </div>
                      <div className="p-3 bg-white/5 rounded-xl border border-white/5">
                        <label className="block text-[10px] font-bold text-white/30 uppercase tracking-wider mb-1">
                          Soil Type
                        </label>
                        <div className="flex items-center gap-2 text-base font-medium text-white">
                          <Tractor className="w-4 h-4 text-white/60" />
                          {property.soilType}
                        </div>
                      </div>
                      <div className="p-3 bg-white/5 rounded-xl border border-white/5">
                        <label className="block text-[10px] font-bold text-white/30 uppercase tracking-wider mb-1">
                          Total Area
                        </label>
                        <div className="flex items-center gap-2 text-base font-medium text-white">
                          <Ruler className="w-4 h-4 text-white/60" />
                          {property.totalArea} {property.areaUnit || "Acres"}
                        </div>
                      </div>
                      <div className="p-3 bg-white/5 rounded-xl border border-white/5">
                        <label className="block text-[10px] font-bold text-white/30 uppercase tracking-wider mb-1">
                          Divisions
                        </label>
                        <div className="flex items-center gap-2 text-base font-medium text-white">
                          <Activity className="w-4 h-4 text-white/60" />
                          {property.divisions || "N/A"}
                        </div>
                      </div>
                    </div>
                  </motion.section>
                </div>

                {/* Sidebar (Right) - Crops + Incidents */}
                <div className="lg:col-span-1 space-y-6">
                  {/* Cultivation (Green Section) */}
                  <motion.section
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 }}
                    className="bg-green-500/10 border border-green-500/20 rounded-2xl p-5"
                  >
                    <h2 className="text-sm font-bold text-green-400 mb-4 flex items-center gap-2 uppercase tracking-wider">
                      <Sprout className="w-4 h-4" />
                      Cultivation
                    </h2>

                    {property.crops && property.crops.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {property.crops.map((crop: string) => (
                          <span
                            key={crop}
                            className="bg-black/40 border border-green-500/30 text-green-300 px-2 py-1 rounded-md text-xs font-medium flex items-center gap-1"
                          >
                            <Leaf className="w-3 h-3" />
                            {crop}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-white/40 italic text-xs">
                        No crops listed.
                      </p>
                    )}

                    <div className="mt-4 pt-4 border-t border-green-500/20">
                      <label className="block text-[10px] font-bold text-green-400/60 uppercase tracking-wider mb-1">
                        Reg. Date
                      </label>
                      <div className="flex items-center gap-2 text-white/80 text-xs font-mono">
                        <Calendar className="w-3 h-3" />
                        <span>
                          {property.createdAt?.seconds
                            ? new Date(
                                property.createdAt.seconds * 1000,
                              ).toLocaleDateString()
                            : "N/A"}
                        </span>
                      </div>
                    </div>
                  </motion.section>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="map" className="mt-0 focus-visible:ring-0">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="bg-white/5 border border-white/10 rounded-2xl p-4 h-[500px]"
              >
                <LocationPicker
                  readOnly={true}
                  initialPosition={property.location || null}
                />
              </motion.div>
            </TabsContent>

            <TabsContent
              value="plots"
              className="mt-0 focus-visible:ring-0 outline-none"
            >
              <SoilPlots property={property} />
            </TabsContent>
          </Tabs>
        </motion.div>
      </div>
    </div>
  );
}
