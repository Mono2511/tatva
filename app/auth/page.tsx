"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Leaf, Loader2, UserCheck, Clock } from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";
import { signInWithPopup, onAuthStateChanged, User } from "firebase/auth";
import { auth, provider, db } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import { toast } from "react-toastify";

export default function AuthPage() {
    const [isLoading, setIsLoading] = useState(false);
    const [user, setUser] = useState<User | null>(null);
    const [countdown, setCountdown] = useState(30);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
            } else {
                setUser(null);
            }
        });

        return () => unsubscribe();
    }, []);

    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (user) {
            interval = setInterval(() => {
                setCountdown((prev) => {
                    if (prev <= 1) {
                        clearInterval(interval);
                        router.push("/profile");
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [user, router]);

    const handleGoogleLogin = async () => {
        setIsLoading(true);
        try {
            const result = await signInWithPopup(auth, provider);

            // Check if user has a profile in Firestore
            const userDoc = await getDoc(doc(db, "farmers", result.user.uid));

            toast.success("Successfully logged in!");

            if (userDoc.exists()) {
                router.push("/profile");
            } else {
                router.push("/onboarding");
            }
        } catch (error: any) {
            console.error("Login failed:", error);
            toast.error("Login failed. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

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

            {/* Auth Card or Already Authenticated Popup */}
            <div className="relative z-10 w-full max-w-md px-4">
                <AnimatePresence mode="wait">
                    {user ? (
                        <motion.div
                            key="authenticated"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ duration: 0.5 }}
                            className="flex flex-col items-center bg-black/60 backdrop-blur-xl border border-green-500/30 rounded-3xl p-8 shadow-2xl shadow-green-900/20 text-center"
                        >
                            <div className="p-4 rounded-full bg-green-500/20 border border-green-500/30 text-green-400 mb-6 relative">
                                <UserCheck className="w-10 h-10" />
                                <motion.div
                                    className="absolute inset-0 rounded-full border border-green-400"
                                    animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0, 0.5] }}
                                    transition={{ repeat: Infinity, duration: 2 }}
                                />
                            </div>

                            <h2 className="text-2xl font-bold text-white mb-2">Already Authenticated</h2>
                            <p className="text-white/60 mb-6">
                                You are trying to access the login page while already logged in as <span className="text-green-400 font-medium">{user.displayName || user.email}</span>.
                            </p>

                            <div className="flex items-center gap-2 text-yellow-400 bg-yellow-400/10 px-4 py-2 rounded-full border border-yellow-400/20 mb-8">
                                <Clock className="w-4 h-4" />
                                <span className="text-sm font-medium">Redirecting in {countdown}s</span>
                            </div>

                            <button
                                onClick={() => router.push("/profile")}
                                className="w-full bg-green-600 hover:bg-green-500 text-white font-medium py-3 rounded-xl transition-all hover:shadow-lg hover:shadow-green-500/20"
                            >
                                Go to Profile Now
                            </button>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="login"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            transition={{ duration: 0.8, ease: "easeOut" }}
                            className="flex flex-col items-center bg-black/30 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl"
                        >
                            {/* Logo */}
                            <motion.div
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ duration: 0.5, delay: 0.2 }}
                                className="flex items-center gap-2 mb-2"
                            >
                                <div className="p-3 rounded-full bg-green-500/10 border border-green-500/20 text-green-400">
                                    <Leaf className="w-8 h-8" />
                                </div>
                            </motion.div>

                            <motion.h1
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.5, delay: 0.3 }}
                                className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-br from-white via-green-100 to-emerald-200 mb-2"
                            >
                                Tatva
                            </motion.h1>

                            <motion.p
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.5, delay: 0.4 }}
                                className="text-white/60 text-center mb-8"
                            >
                                Empowering Agriculture with AI
                            </motion.p>

                            {/* Google Sign In Button */}
                            <motion.button
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5, delay: 0.5 }}
                                whileHover={{ scale: 1.02, backgroundColor: "rgba(255, 255, 255, 0.1)" }}
                                whileTap={{ scale: 0.98 }}
                                onClick={handleGoogleLogin}
                                disabled={isLoading}
                                className="w-full flex items-center justify-center gap-3 bg-white/5 border border-white/10 hover:border-white/20 text-white py-4 rounded-xl transition-all group disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isLoading ? (
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                ) : (
                                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                                        <path
                                            fill="currentColor"
                                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                        />
                                        <path
                                            fill="currentColor"
                                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                        />
                                        <path
                                            fill="currentColor"
                                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                                        />
                                        <path
                                            fill="currentColor"
                                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                        />
                                    </svg>
                                )}
                                <span className="font-medium">
                                    {isLoading ? "Signing in..." : "Sign in with Google"}
                                </span>
                            </motion.button>

                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.5, delay: 0.6 }}
                                className="mt-6 text-sm text-white/40"
                            >
                                <Link href="/" className="hover:text-white/80 transition-colors">
                                    Back to Home
                                </Link>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
