"use client";

import { motion } from "framer-motion";
import { Leaf, Loader2, MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { toast } from "react-toastify";
import { indianStatesAndCities } from "@/lib/indian-cities-states";
import { generateFarmerId } from "@/lib/utils";
import { useTranslate } from "@/lib/hooks/use-translate";

export default function OnboardingPage() {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [selectedState, setSelectedState] = useState("");
    const [selectedCity, setSelectedCity] = useState("");
    const [cities, setCities] = useState<string[]>([]);
    const router = useRouter();

    // Translation hooks
    const completeProfile = useTranslate("COMPLETE YOUR PROFILE");
    const welcomeText = useTranslate("Welcome");
    const locationDetails = useTranslate("Please provide your location details to complete the registration.");
    const stateLabel = useTranslate("State");
    const selectState = useTranslate("Select your State");
    const cityLabel = useTranslate("City");
    const selectCity = useTranslate("Select your City");
    const completeReg = useTranslate("Complete Registration");
    const registering = useTranslate("Registering...");

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (!currentUser) {
                router.push("/auth");
                return;
            }

            // Check if user already has a profile
            try {
                const userDoc = await getDoc(doc(db, "farmers", currentUser.uid));
                if (userDoc.exists()) {
                    router.push("/profile");
                    return;
                }
            } catch (error) {
                console.error("Error checking user existence:", error);
            }

            setUser(currentUser);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [router]);

    useEffect(() => {
        if (selectedState) {
            setCities(indianStatesAndCities[selectedState] || []);
            setSelectedCity("");
        } else {
            setCities([]);
        }
    }, [selectedState]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !selectedState || !selectedCity) {
            toast.error("Please select both State and City.");
            return;
        }

        setIsSubmitting(true);

        try {
            const farmerId = generateFarmerId();
            const displayName = user.displayName || "Farmer";
            const avatarUrl = `https://avatar.iran.liara.run/username?username=${displayName.replace(/\s+/g, "+")}`;

            const userData = {
                name: displayName,
                email: user.email,
                uid: user.uid,
                photoURL: avatarUrl,
                state: selectedState,
                city: selectedCity,
                farmerId: farmerId,
                createdAt: serverTimestamp(),
            };

            await setDoc(doc(db, "farmers", user.uid), userData);

            toast.success("Registration Complete!");
            router.push("/profile");
        } catch (error) {
            console.error("Error saving profile:", error);
            toast.error("Failed to save profile. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-black flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-green-500 animate-spin" />
            </div>
        );
    }

    if (!user) return null;

    return (
        <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-black selection:bg-green-100 selection:text-green-900">
            {/* Background Video */}
            <div className="absolute inset-0 z-0">
                <video
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-full h-full object-cover opacity-40"
                >
                    <source src="/bgvideo.mp4" type="video/mp4" />
                </video>
                {/* Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/60" />
            </div>

            {/* Background Decor */}
            <div className="absolute inset-0 w-full h-full pointer-events-none z-0 mix-blend-overlay">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.1 }}
                    transition={{ duration: 2 }}
                    className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] bg-green-500 rounded-full blur-[100px]"
                />
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.1 }}
                    transition={{ duration: 2, delay: 0.5 }}
                    className="absolute top-[20%] -right-[10%] w-[40%] h-[40%] bg-emerald-500 rounded-full blur-[100px]"
                />
            </div>

            {/* Onboarding Card */}
            <div className="relative z-10 w-full max-w-md px-4">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="bg-black/40 backdrop-blur-2xl border border-white/10 rounded-3xl p-8 shadow-2xl"
                >
                    <div className="flex items-center gap-2 mb-6 text-green-400">
                        <div className="p-2 rounded-full bg-green-500/10 border border-green-500/20">
                            <Leaf className="w-5 h-5" />
                        </div>
                        <span className="font-semibold tracking-wide">{completeProfile}</span>
                    </div>

                    <h1 className="text-3xl font-bold text-white mb-2">{welcomeText}, {user.displayName?.split(" ")[0] || "Farmer"}</h1>
                    <p className="text-white/60 mb-8">
                        {locationDetails}
                    </p>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-white/80 ml-1">{stateLabel}</label>
                            <div className="relative">
                                <select
                                    value={selectedState}
                                    onChange={(e) => setSelectedState(e.target.value)}
                                    className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3.5 appearance-none focus:outline-none focus:border-green-500/50 focus:bg-white/10 transition-all font-medium"
                                >
                                    <option value="" disabled className="bg-zinc-900 text-white/50">{selectState}</option>
                                    {Object.keys(indianStatesAndCities).sort().map((state) => (
                                        <option key={state} value={state} className="bg-zinc-900 text-white">
                                            {state}
                                        </option>
                                    ))}
                                </select>
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-white/40">
                                    <MapPin className="w-4 h-4" />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-white/80 ml-1 opacity-100 transition-opacity">{cityLabel}</label>
                            <div className="relative">
                                <select
                                    value={selectedCity}
                                    onChange={(e) => setSelectedCity(e.target.value)}
                                    disabled={!selectedState}
                                    className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3.5 appearance-none focus:outline-none focus:border-green-500/50 focus:bg-white/10 transition-all font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <option value="" disabled className="bg-zinc-900 text-white/50">{selectCity}</option>
                                    {cities.sort().map((city) => (
                                        <option key={city} value={city} className="bg-zinc-900 text-white">
                                            {city}
                                        </option>
                                    ))}
                                </select>
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-white/40">
                                    <MapPin className="w-4 h-4" />
                                </div>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isSubmitting || !selectedState || !selectedCity}
                            className="w-full bg-green-600 hover:bg-green-500 text-white font-semibold py-4 rounded-xl transition-all hover:shadow-lg hover:shadow-green-500/25 disabled:opacity-50 disabled:cursor-not-allowed mt-4 flex items-center justify-center gap-2"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    {registering}
                                </>
                            ) : (
                                completeReg
                            )}
                        </button>
                    </form>
                </motion.div>
            </div>
        </div>
    );
}
