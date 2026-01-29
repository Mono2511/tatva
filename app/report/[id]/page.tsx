"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { useRouter, useParams } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import Link from "next/link";
import { ArrowLeft, Calendar, FileWarning, AlertCircle, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";

export default function IncidentDetailPage() {
    const [user, setUser] = useState<User | null>(null);
    const [incident, setIncident] = useState<any>(null);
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
                    await fetchIncident(id as string);
                }
            }
        });
        return () => unsubscribe();
    }, [router, id]);

    const fetchIncident = async (incidentDocId: string) => {
        try {
            // Try fetching by Doc ID first
            let docRef = doc(db, "incidents", incidentDocId);
            let docSnap = await getDoc(docRef);

            if (docSnap.exists()) {
                setIncident({ id: docSnap.id, ...docSnap.data() });
            } else {
                console.log("No such document!");
                router.push("/dashboard");
            }
        } catch (error) {
            console.error("Error fetching incident:", error);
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

    if (!incident) return null;

    const getStatusColor = (status: string) => {
        switch (status?.toLowerCase()) {
            case "open": return "text-red-400 bg-red-500/10 border-red-500/20 shadow-[0_0_15px_-3px_rgba(239,68,68,0.3)]";
            case "resolved": return "text-green-400 bg-green-500/10 border-green-500/20 shadow-[0_0_15px_-3px_rgba(34,197,94,0.3)]";
            case "in progress": return "text-yellow-400 bg-yellow-500/10 border-yellow-500/20 shadow-[0_0_15px_-3px_rgba(234,179,8,0.3)]";
            default: return "text-white/60 bg-white/5 border-white/10";
        }
    };

    return (
        <div className="relative min-h-screen w-full flex items-center justify-center bg-black text-white selection:bg-green-100 selection:text-green-900 overflow-x-hidden pt-10 pb-10">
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
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/80" />
            </div>

            {/* Background Decor */}
            <div className="fixed inset-0 w-full h-full pointer-events-none z-0 mix-blend-overlay">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.15 }}
                    transition={{ duration: 2 }}
                    className="absolute -top-[20%] -right-[10%] w-[50%] h-[50%] bg-red-500 rounded-full blur-[100px]"
                />
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.1 }}
                    transition={{ duration: 2, delay: 0.5 }}
                    className="absolute -bottom-[20%] -left-[10%] w-[50%] h-[50%] bg-green-500 rounded-full blur-[100px]"
                />
            </div>

            <div className="relative z-10 w-full px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto flex flex-col justify-center">

                <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.4 }}
                    className="bg-black/40 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden"
                >
                    {/* Decorative top border */}
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-50" />

                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-8">
                        {/* Title & Meta */}
                        <div className="flex-1">
                            <div className="flex items-center gap-3 mb-3 text-white/40 text-xs font-mono uppercase tracking-widest">
                                <span>Incident #{incident.incidentId}</span>
                                <span className="w-1 h-1 rounded-full bg-white/20" />
                                <span className="flex items-center gap-1.5 text-white/60">
                                    <Calendar className="w-3 h-3" />
                                    {incident.createdAt?.seconds
                                        ? new Date(incident.createdAt.seconds * 1000).toLocaleDateString(undefined, {
                                            year: 'numeric',
                                            month: 'long',
                                            day: 'numeric'
                                        })
                                        : "N/A"}
                                </span>
                            </div>
                            <h1 className="text-3xl md:text-4xl font-bold text-white mb-4 leading-tight">
                                {incident.title}
                            </h1>
                            <div className="flex flex-wrap items-center gap-3">
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-white/80 text-xs sm:text-sm">
                                    <FileWarning className="w-4 h-4" />
                                    <span className="capitalize font-medium">{incident.type?.replace("_", " ")}</span>
                                </div>
                                <span className={`px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wider border flex items-center gap-2 backdrop-blur-md ${getStatusColor(incident.status)}`}>
                                    {incident.status === "open" ? <AlertCircle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                                    {incident.status}
                                </span>
                            </div>
                        </div>

                        {/* Actions (Right Side) */}
                        <div className="shrink-0 flex flex-col sm:flex-row gap-3">
                            <Link href={`/property/${incident.propertyId}`}>
                                <button className="whitespace-nowrap group relative px-5 py-2.5 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 text-white text-sm font-bold shadow-lg shadow-green-900/40 hover:shadow-green-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 overflow-hidden flex items-center gap-2">
                                    <span className="relative z-10">View Property</span>
                                    <ArrowLeft className="w-4 h-4 rotate-180 relative z-10 group-hover:translate-x-1 transition-transform" />
                                    <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                                </button>
                            </Link>
                        </div>
                    </div>

                    {/* Description Block */}
                    <div className="pt-6 border-t border-white/10">
                        <div className="prose prose-invert max-w-none">
                            <h3 className="text-xs font-bold text-white/40 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <span className="w-6 h-[1px] bg-white/20"></span>
                                Incident Description
                            </h3>
                            <div className="text-white/80 leading-relaxed whitespace-pre-wrap text-base font-light bg-black/20 p-5 rounded-2xl border border-white/5">
                                {incident.description}
                            </div>
                        </div>
                    </div>

                    {/* Evidence Gallery */}
                    {incident.images && incident.images.length > 0 && (
                        <div className="pt-8 border-t border-white/10 mt-8">
                            <h3 className="text-xs font-bold text-white/40 uppercase tracking-widest mb-6 flex items-center gap-2">
                                <span className="w-6 h-[1px] bg-white/20"></span>
                                Visual Evidence ({incident.images.length})
                            </h3>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {incident.images.map((img: string, idx: number) => (
                                    <div
                                        key={idx}
                                        className="group relative aspect-square rounded-2xl overflow-hidden border border-white/10 bg-black/40 cursor-pointer"
                                        onClick={() => window.open(img, '_blank')}
                                    >
                                        <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-all duration-500 z-10" />
                                        <img
                                            src={img}
                                            alt={`Evidence ${idx + 1}`}
                                            className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700"
                                        />
                                        <div className="absolute bottom-2 right-2 bg-black/60 backdrop-blur-md px-2 py-1 rounded-lg text-[10px] font-mono text-white/80 border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                                            IMG_{idx + 1}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                </motion.div>
            </div>
        </div>
    );
}
