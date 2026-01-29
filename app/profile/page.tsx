"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  Leaf,
  LogOut,
  Mail,
  User,
  LayoutDashboard,
  MapPin,
  Calendar,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { toast } from "react-toastify";

export default function ProfilePage() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profileData, setProfileData] = useState<any>(null);
  const router = useRouter();

  // Verification States
  // Verification States - Moved to /verify page

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        router.push("/auth");
      } else {
        setUser(currentUser);
        try {
          const userDocRef = doc(db, "farmers", currentUser.uid);
          const userDoc = await getDoc(userDocRef);

          if (userDoc.exists()) {
            const data = userDoc.data();
            setProfileData(data);

            // Sync Avatar
            const displayName = data.name || currentUser.displayName || "User";
            const expectedAvatarUrl = `https://avatar.iran.liara.run/username?username=${displayName.replace(/\s+/g, "+")}`;
            if (data.photoURL !== expectedAvatarUrl) {
              await updateDoc(userDocRef, { photoURL: expectedAvatarUrl });
              setProfileData((prev: any) => ({
                ...prev,
                photoURL: expectedAvatarUrl,
              }));
            }
          }
        } catch (error) {
          console.error("Error fetching profile:", error);
        }
      }
    });
    return () => unsubscribe();
  }, [router]);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      router.push("/auth");
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  if (!user) return null;

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-black selection:bg-green-100 selection:text-green-900 pb-24">
      {/* Background Video */}
      <div className="absolute inset-0 z-0">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover opacity-30"
        >
          <source src="/bgvideo.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/80" />
      </div>

      {/* Profile Content Container */}
      <div className="relative z-10 w-full max-w-6xl px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="flex flex-col md:flex-row gap-6 md:gap-8 items-stretch"
        >
          {/* LEFT COLUMN: Identity Card */}
          <div className="w-full md:w-1/3 bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl p-8 flex flex-col items-center justify-between shadow-2xl">
            <div className="flex flex-col items-center w-full">
              <div className="flex items-center gap-2 mb-8 text-green-400 opacity-90 self-start">
                <Leaf className="w-5 h-5" />
                <span className="font-bold tracking-tight">FARMER PROFILE</span>
              </div>

              {/* Avatar */}
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="mb-6 relative group"
              >
                <div className="p-1.5 rounded-full bg-gradient-to-br from-green-400 to-emerald-600 shadow-xl shadow-green-900/40">
                  <div className="rounded-full overflow-hidden w-40 h-40 border-4 border-black relative bg-zinc-900 flex items-center justify-center">
                    {profileData?.photoURL || user.photoURL ? (
                      <Image
                        src={profileData?.photoURL || user.photoURL}
                        alt={user.displayName || "User"}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <User className="w-16 h-16 text-zinc-500" />
                    )}
                  </div>
                </div>
                <div className="absolute bottom-2 right-4 w-6 h-6 bg-green-500 border-4 border-black rounded-full" />
              </motion.div>

              <h1 className="text-3xl font-bold text-white mb-2 text-center">
                {user.displayName || "Agriculture Enthusiast"}
              </h1>

              <div className="flex items-center gap-2 text-white/50 bg-white/5 px-4 py-2 rounded-full mb-8">
                <Mail className="w-4 h-4" />
                <span className="text-sm">{user.email}</span>
              </div>
            </div>

            {/* Unverified: Special Large Button */}
            {!profileData?.emailVerified && (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => router.push("/verify")}
                className="w-full mb-6 group bg-green-600 hover:bg-green-500 text-white px-4 py-4 rounded-xl flex items-center justify-center gap-3 shadow-xl shadow-green-900/20 transition-all border border-green-500/20"
              >
                <ShieldCheck className="w-5 h-5 animate-pulse" />
                <span className="font-bold tracking-wide">
                  VERIFY PROFILE NOW
                </span>
              </motion.button>
            )}

            <div className="w-full border-t border-white/10 pt-6 mt-auto">
              <div className="flex justify-between items-center text-sm text-white/40 font-mono">
                <span>MEMBER SINCE</span>
                <span>
                  {user.metadata.creationTime
                    ? new Date(user.metadata.creationTime)
                        .toLocaleDateString("en-US", {
                          month: "short",
                          year: "numeric",
                        })
                        .toUpperCase()
                    : "N/A"}
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Details & Actions Grid */}
          <div className="w-full md:w-2/3 flex flex-col gap-6">
            {/* Status Stats Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Verification Badge */}
              <div
                className={`backdrop-blur-xl p-6 rounded-3xl flex flex-col items-center justify-center text-center transition-all ${profileData?.emailVerified ? "bg-green-600/20 border border-green-500/20" : "bg-amber-500/10 border border-amber-500/20"}`}
              >
                {profileData?.emailVerified ? (
                  <>
                    <CheckCircle2 className="w-8 h-8 text-green-400 mb-2" />
                    <span className="text-green-200 text-xs font-bold uppercase tracking-wider mb-1">
                      Status
                    </span>
                    <span className="text-white font-bold text-lg">
                      Verified
                    </span>
                    {profileData.verifiedAt && (
                      <span className="text-[10px] text-green-200/50 font-mono mt-1">
                        {new Date(profileData.verifiedAt).toLocaleDateString()}
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-8 h-8 text-amber-500 mb-2" />
                    <span className="text-amber-200/60 text-xs font-bold uppercase tracking-wider mb-1">
                      Status
                    </span>
                    <span className="text-amber-500 font-bold text-lg">
                      Pending
                    </span>
                  </>
                )}
              </div>

              <div className="bg-white/5 border border-white/10 backdrop-blur-xl p-6 rounded-3xl flex flex-col items-center justify-center text-center">
                <LayoutDashboard className="w-8 h-8 text-white/40 mb-2" />
                <span className="text-white/40 text-xs font-bold uppercase tracking-wider mb-1">
                  Properties
                </span>
                <span className="text-white font-bold text-lg">Active</span>
              </div>
              <div className="bg-white/5 border border-white/10 backdrop-blur-xl p-6 rounded-3xl flex flex-col items-center justify-center text-center">
                <Calendar className="w-8 h-8 text-white/40 mb-2" />
                <span className="text-white/40 text-xs font-bold uppercase tracking-wider mb-1">
                  Last Login
                </span>
                <span className="text-white font-bold text-lg">Today</span>
              </div>
            </div>

            {/* Detailed Info Grid */}
            {profileData && (
              <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="space-y-1">
                  <span className="text-xs text-white/40 uppercase tracking-wider">
                    Farmer ID
                  </span>
                  <div className="text-green-400 font-mono font-bold text-xl truncate">
                    {profileData.farmerId}
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-xs text-white/40 uppercase tracking-wider">
                    Country
                  </span>
                  <div className="text-white font-medium text-lg">India</div>
                </div>
                <div className="space-y-1">
                  <span className="text-xs text-white/40 uppercase tracking-wider">
                    State
                  </span>
                  <div className="text-white font-medium text-lg truncate">
                    {profileData.state}
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-xs text-white/40 uppercase tracking-wider">
                    City/District
                  </span>
                  <div className="text-white font-medium text-lg truncate flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-white/40" />
                    {profileData.city}
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-auto">
              <button
                onClick={() => router.push("/dashboard")}
                className="group flex items-center justify-center gap-3 bg-white text-black py-5 rounded-2xl transition-all font-bold hover:shadow-[0_0_20px_rgba(255,255,255,0.3)] hover:scale-[1.02]"
              >
                <LayoutDashboard className="w-5 h-5 group-hover:rotate-3 transition-transform" />
                Open Dashboard
              </button>

              <button
                onClick={handleSignOut}
                className="group flex items-center justify-center gap-3 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white border border-red-500/20 py-5 rounded-2xl transition-all font-bold"
              >
                <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                Sign Out
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
