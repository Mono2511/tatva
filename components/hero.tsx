"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Leaf } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { useTranslate } from "@/lib/hooks/use-translate";

export function Hero() {
    const ref = useRef(null);
    const { scrollYProgress } = useScroll({
        target: ref,
        offset: ["start start", "end start"],
    });

    const y = useTransform(scrollYProgress, [0, 1], ["0%", "50%"]);
    const opacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);

    // Translation hooks
    const badgeText = useTranslate("Empowering Agriculture with AI");
    const getStartedText = useTranslate("Get Started");
    const learnMoreText = useTranslate("Learn More");

    return (
        <section ref={ref} className="relative min-h-screen flex items-center justify-center overflow-hidden bg-black selection:bg-green-100 selection:text-green-900">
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
                {/* Gradient Overlay for better text visibility */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/60" />
            </div>

            {/* Background Decor - Reduced visibility as video is primary */}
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

            <div className="container px-4 md:px-6 relative z-10 flex flex-col items-center text-center">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-green-100 text-sm font-medium mb-8"
                >
                    <Leaf className="w-4 h-4" />
                    <span>{badgeText}</span>
                </motion.div>

                <motion.h1
                    style={{ y, opacity }}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className="text-8xl md:text-[18rem] leading-none tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-white via-green-100 to-emerald-200 mb-12 drop-shadow-2xl pb-4 relative z-20"
                >
                    Tatva
                </motion.h1>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.5 }}
                    className="flex flex-col sm:flex-row gap-5 w-full sm:w-auto items-center"
                >
                    <Link href="/dashboard">
                        <button className="inline-flex items-center justify-center gap-2 h-14 px-10 rounded-full bg-green-600 text-white text-lg hover:bg-green-500 transition-all shadow-lg hover:shadow-green-500/25 hover:-translate-y-1">
                            {getStartedText}
                            <ArrowRight className="w-5 h-5" />
                        </button>
                    </Link>
                    <Link href="#about">
                        <button className="inline-flex items-center justify-center gap-2 h-14 px-10 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-white text-lg hover:bg-white/20 transition-all shadow-lg hover:-translate-y-1">
                            {learnMoreText}
                        </button>
                    </Link>
                </motion.div>
            </div>
        </section>
    );
}
