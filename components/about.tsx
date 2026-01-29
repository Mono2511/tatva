"use client";

import { motion } from "framer-motion";
import { CheckCircle2, AlertTriangle, Bug, CloudLightning, Activity } from "lucide-react";
import Image from "next/image";
import { INDIA_MAP_URL } from "@/lib/constants";
import { useTranslate } from "@/lib/hooks/use-translate";

export function About() {
    const heading1 = useTranslate("Empowering the");
    const heading2 = useTranslate("Indian Farmer");
    const intro = useTranslate("Agriculture is the heart of India, but modern challenges threaten our food security. We are tackling the critical issues that plague our fields today:");
    const tagline = useTranslate("Tatva brings modern science to traditional wisdom.");

    const issue1 = useTranslate("Rampant Crop Diseases & Fungal Infections");
    const issue2 = useTranslate("Attacks by Invasive Insects & Pests");
    const issue3 = useTranslate("Unpredictable Natural Calamities");
    const issue4 = useTranslate("Lack of Proper Diagnostics & Cures");

    return (
        <section id="about" className="py-24 relative overflow-hidden bg-black min-h-screen flex items-center">{" "}
            {/* Background Video */}
            <div className="absolute inset-0 z-0">
                <video
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-full h-full object-cover opacity-90"
                >
                    <source src="/end.mp4" type="video/mp4" />
                </video>
                {/* Blur Field & Dark Overlay */}
                <div className="absolute inset-0 bg-black/20 backdrop-blur-[2px]" />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/80" />
            </div>

            <div className="container px-4 md:px-6 relative z-10">
                <div className="grid md:grid-cols-2 gap-16 items-center">

                    {/* Left Column: Styled Card Design */}
                    <motion.div
                        initial={{ opacity: 0, x: -50 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8 }}
                        className="relative"
                    >
                        <div className="aspect-square rounded-[3rem] bg-gradient-to-br from-green-500 to-emerald-700 opacity-20 absolute -inset-4 transform rotate-6 blur-2xl"></div>
                        <div className="aspect-square rounded-[2.5rem] bg-white/5 backdrop-blur-md shadow-2xl overflow-hidden relative flex items-center justify-center border border-white/10 p-8">
                            {/* Replaced 'Tatva' text with Map Image */}
                            <div className="relative w-full h-full opacity-90 hover:opacity-100 transition-opacity">
                                <Image
                                    src={INDIA_MAP_URL}
                                    alt="Indian Agricultural Map"
                                    fill
                                    className="object-contain scale-110 p-2 hover:scale-120 transition-transform duration-700 drop-shadow-2xl"
                                />
                            </div>
                        </div>
                    </motion.div>

                    {/* Right Column: Content */}
                    <motion.div
                        initial={{ opacity: 0, x: 50 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8 }}
                        className="relative"
                    >
                        <div className="rounded-[3rem] bg-gradient-to-tl from-emerald-500 to-green-700 opacity-20 absolute -inset-4 transform -rotate-6 blur-2xl"></div>
                        <div className="rounded-[2.5rem] bg-white/5 backdrop-blur-md shadow-2xl border border-white/10 p-8 md:p-10 relative">
                            <h2 className="text-3xl md:text-5xl font-bold mb-6 text-white leading-tight">
                                {heading1}{" "}
                                <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-500">{heading2}</span>
                            </h2>

                            <p className="text-lg text-white/70 mb-8 leading-relaxed">
                                {intro}
                            </p>

                            <div className="space-y-5">
                                {[
                                    {
                                        text: issue1,
                                        icon: AlertTriangle,
                                        color: "text-amber-400 bg-amber-500/10 border-amber-500/20"
                                    },
                                    {
                                        text: issue2,
                                        icon: Bug,
                                        color: "text-red-400 bg-red-500/10 border-red-500/20"
                                    },
                                    {
                                        text: issue3,
                                        icon: CloudLightning,
                                        color: "text-blue-400 bg-blue-500/10 border-blue-500/20"
                                    },
                                    {
                                        text: issue4,
                                        icon: Activity,
                                        color: "text-green-400 bg-green-500/10 border-green-500/20"
                                    }
                                ].map((item, idx) => (
                                    <div key={idx} className="flex items-center gap-4 group">
                                        <div className={`p-3 rounded-full border ${item.color} transition-transform group-hover:scale-110`}>
                                            <item.icon className="w-5 h-5" />
                                        </div>
                                        <span className="text-white/90 font-medium text-lg group-hover:text-white transition-colors">{item.text}</span>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-8 pt-6 border-t border-white/10">
                                <p className="text-white/50 italic">
                                    "{tagline}"
                                </p>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </div>
        </section>
    );
}
