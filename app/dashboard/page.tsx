"use client";

import { motion } from "framer-motion";
import { Leaf, Plus, Loader2, MapPin, Building, Search, Trash2, FileWarning } from "lucide-react";
import { useEffect, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { collection, query, where, getDocs, orderBy, deleteDoc, doc } from "firebase/firestore";
import Link from "next/link";
import Image from "next/image";
import { toast } from "react-toastify";
import { useTranslate } from "@/lib/hooks/use-translate";

export default function DashboardPage() {
    const [user, setUser] = useState<User | null>(null);
    const [properties, setProperties] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();

    // Translation hooks
    const dashboard = useTranslate("Dashboard");
    const manageProp = useTranslate("Manage your agricultural properties.");
    const activeReports = useTranslate("Active Reports");
    const createProperty = useTranslate("Create Property");
    const noPropertiesTitle = useTranslate("No Properties Yet");
    const noPropertiesDesc = useTranslate("Start by adding your first farm, greenhouse, or garden to monitor and manage.");
    const addFirstProperty = useTranslate("Add your first property");
    const viewDetails = useTranslate("View Details");
    const deleteConfirm = useTranslate("Are you sure you want to delete this property? This action cannot be undone.");

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (!currentUser) {
                router.push("/auth");
            } else {
                setUser(currentUser);
                await fetchProperties(currentUser.uid);
            }
        });
        return () => unsubscribe();
    }, [router]);

    const fetchProperties = async (userId: string) => {
        try {
            const q = query(
                collection(db, "properties"),
                where("userId", "==", userId)
            );
            const querySnapshot = await getDocs(q);
            const props = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setProperties(props);
        } catch (error) {
            console.error("Error fetching properties:", error);
            toast.error("Failed to load properties.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (propertyId: string) => {
        if (window.confirm(deleteConfirm)) {
            try {
                await deleteDoc(doc(db, "properties", propertyId));
                setProperties(prev => prev.filter(p => p.id !== propertyId));
                toast.success("Property deleted successfully.");
            } catch (error) {
                console.error("Error deleting property:", error);
                toast.error("Failed to delete property.");
            }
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
        <div className="relative min-h-screen bg-black selection:bg-green-100 selection:text-green-900">
            {/* Background Video */}
            <div className="fixed inset-0 z-0">
                <video
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-full h-full object-cover opacity-30"
                >
                    <source src="/bgvideo.mp4" type="video/mp4" />
                </video>
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/80" />
            </div>            

            <div className="relative z-10 pt-24 pb-24 px-4 sm:px-8 max-w-7xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10">
                    <div>
                        <h1 className="text-3xl font-bold text-white mb-2">{dashboard}</h1>
                        <p className="text-white/60">{manageProp}</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <Link
                            href="/reports"
                            className="flex items-center justify-center gap-2 bg-red-600/20 hover:bg-red-600/40 text-red-500 border border-red-500/20 px-6 py-3 rounded-xl font-semibold transition-all hover:shadow-lg hover:shadow-red-500/10"
                        >
                            <FileWarning className="w-5 h-5" />
                            {activeReports}
                        </Link>
                        <Link
                            href="/property/create"
                            className="flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white px-6 py-3 rounded-xl font-semibold transition-all hover:shadow-lg hover:shadow-green-500/20"
                        >
                            <Plus className="w-5 h-5" />
                            {createProperty}
                        </Link>
                    </div>
                </div>

                {/* Properties Grid */}
                {properties.length === 0 ? (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex flex-col items-center justify-center py-20 bg-white/5 border border-white/5 rounded-3xl text-center"
                    >
                        <div className="p-4 rounded-full bg-white/5 mb-4">
                            <Leaf className="w-8 h-8 text-white/20" />
                        </div>
                        <h3 className="text-xl font-semibold text-white mb-2">{noPropertiesTitle}</h3>
                        <p className="text-white/40 mb-6 max-w-sm">{noPropertiesDesc}</p>
                        <Link
                            href="/property/create"
                            className="flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white px-6 py-3 rounded-xl font-semibold transition-all hover:shadow-lg hover:shadow-green-500/20"
                        >
                            <Plus className="w-5 h-5" />
                            {addFirstProperty}
                        </Link>
                    </motion.div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {properties.map((property, index) => (
                            <motion.div
                                key={property.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.1 }}
                                className="group relative bg-black/40 backdrop-blur-xl border border-white/10 rounded-3xl p-6 hover:border-green-500/50 transition-all hover:shadow-2xl hover:shadow-green-900/20 cursor-pointer"
                            >
                                <div className="absolute inset-0 bg-green-500/5 opacity-0 group-hover:opacity-100 rounded-3xl transition-opacity" />

                                <div className="relative z-10">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="p-3 rounded-2xl bg-white/10 border border-white/5 text-green-400 group-hover:scale-110 transition-transform">
                                            <Building className="w-6 h-6" />
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <span className="text-xs font-mono text-white/30 px-2 py-1 rounded-full bg-white/5 uppercase tracking-wider">
                                                {property.type}
                                            </span>
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    e.preventDefault();
                                                    handleDelete(property.id);
                                                }}
                                                className="p-2 -mr-2 -mt-2 text-white/20 hover:text-red-500 hover:bg-red-500/10 rounded-full transition-all"
                                                title="Delete Property"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>

                                    <h3 className="text-xl font-bold text-white mb-2 group-hover:text-green-400 transition-colors">
                                        {property.name}
                                    </h3>

                                    <div className="flex items-center gap-2 text-white/50 mb-6">
                                        <MapPin className="w-4 h-4" />
                                        <span className="text-sm">{property.city}, {property.state}</span>
                                    </div>

                                    <div className="pt-4 border-t border-white/5 flex justify-between items-center">
                                        <span className="text-xs text-white/30">
                                            ID: {property.id.slice(0, 8)}...
                                        </span>
                                        <Link href={`/property/${property.id}`} className="text-sm font-medium text-green-400 group-hover:translate-x-1 transition-transform">
                                            {viewDetails} &rarr;
                                        </Link>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
