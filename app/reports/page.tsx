"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { collection, query, where, getDocs, deleteDoc, doc } from "firebase/firestore";
import Link from "next/link";
import { ArrowLeft, FileWarning, Calendar, MapPin, AlertCircle, CheckCircle2, Trash2, Loader2, Home, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "react-toastify";

export default function ReportsPage() {
    const [user, setUser] = useState<User | null>(null);
    const [reports, setReports] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();

    // Withdrawal Modal State
    const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
    const [withdrawalReportId, setWithdrawalReportId] = useState<string | null>(null);
    const [withdrawalReason, setWithdrawalReason] = useState("");
    const [isWithdrawing, setIsWithdrawing] = useState(false);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (!currentUser) {
                router.push("/auth");
            } else {
                setUser(currentUser);
                await fetchReports(currentUser.uid);
            }
        });
        return () => unsubscribe();
    }, [router]);

    const fetchReports = async (userId: string) => {
        try {
            const q = query(
                collection(db, "incidents"),
                where("userId", "==", userId)
            );
            const snapshot = await getDocs(q);
            const reportData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

            reportData.sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));

            setReports(reportData);
        } catch (error) {
            console.error("Error fetching reports:", error);
            toast.error("Failed to load reports.");
        } finally {
            setIsLoading(false);
        }
    };

    const openWithdrawModal = (reportId: string, e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setWithdrawalReportId(reportId);
        setWithdrawalReason("");
        setIsWithdrawModalOpen(true);
    };

    const handleConfirmWithdraw = async () => {
        if (!withdrawalReportId || !withdrawalReason) {
            toast.warning("Please provide a reason for withdrawal.");
            return;
        }

        setIsWithdrawing(true);
        try {
            // Find report details for email
            const report = reports.find(r => r.id === withdrawalReportId);

            if (report && user?.email) {
                // Prepare Email Content
                const emailHtml = `
                 <!DOCTYPE html>
                 <html>
                 <head>
                     <style>
                         body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #000000; color: #ffffff; margin: 0; padding: 0; }
                         .container { max-width: 600px; margin: 0 auto; background-color: #09090b; border: 1px solid #27272a; border-radius: 16px; overflow: hidden; margin-top: 40px; margin-bottom: 40px; }
                         .header { background-color: #18181b; padding: 30px; border-bottom: 1px solid #27272a; text-align: center; }
                         .header h1 { margin: 0; color: #ffffff; font-size: 24px; letter-spacing: 1px; }
                         .header span { color: #22c55e; }
                         .content { padding: 40px 30px; }
                         .badge { display: inline-block; background-color: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.2); color: #ef4444; padding: 6px 12px; border-radius: 9999px; font-size: 12px; font-weight: bold; text-transform: uppercase; margin-bottom: 20px; }
                         .section-title { font-size: 12px; font-weight: bold; color: #71717a; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 10px; margin-top: 30px; border-bottom: 1px solid #27272a; padding-bottom: 5px; }
                         .info-grid { display: table; width: 100%; border-collapse: collapse; }
                         .info-row { display: table-row; }
                         .info-label { display: table-cell; padding: 8px 0; color: #a1a1aa; font-size: 14px; width: 40%; }
                         .info-value { display: table-cell; padding: 8px 0; color: #ffffff; font-size: 14px; font-weight: 500; }
                         .description-box { background-color: #18181b; border: 1px solid #27272a; border-radius: 12px; padding: 20px; color: #d4d4d8; font-size: 15px; line-height: 1.6; margin-top: 10px; }
                         .footer { background-color: #18181b; padding: 20px; text-align: center; color: #52525b; font-size: 12px; border-top: 1px solid #27272a; }
                     </style>
                 </head>
                 <body>
                     <div class="container">
                         <div class="header">
                            <h1>TATVA<span>AGRO</span></h1>
                         </div>
                         <div class="content">
                             <div style="text-align: center;">
                                 <span class="badge">Incident Report Withdrawn</span>
                                 <h2 style="margin-top: 0; font-size: 28px; margin-bottom: 10px;">Report #${report.incidentId}</h2>
                                 <p style="color: #a1a1aa; margin-top: 0;">You have successfully withdrawn this incident report.</p>
                             </div>
 
                             <div class="section-title">Withdrawn Reason</div>
                             <div class="description-box" style="border-color: #ef4444; color: #fca5a5;">
                                 ${withdrawalReason.replace(/\n/g, '<br>')}
                             </div>
 
                             <div class="section-title">Original Report Details</div>
                             <div class="info-grid">
                                 <div class="info-row">
                                     <span class="info-label">Property Name</span>
                                     <span class="info-value">${report.propertySnapshot?.name || "N/A"}</span>
                                 </div>
                                  <div class="info-row">
                                     <span class="info-label">Incident Type</span>
                                     <span class="info-value">${report.title}</span>
                                 </div>
                                 <div class="info-row">
                                     <span class="info-label">Date Reported</span>
                                     <span class="info-value">${report.createdAt?.seconds ? new Date(report.createdAt.seconds * 1000).toLocaleDateString() : 'N/A'}</span>
                                 </div>
                             </div>

                             <div class="description-box">
                                 ${report.description}
                             </div>
                         </div>
                         <div class="footer">
                             <p>&copy; ${new Date().getFullYear()} Tatva Agro Tech. All rights reserved.</p>
                         </div>
                     </div>
                 </body>
                 </html>
                 `;

                await fetch('/api/send-mail', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        recipients: [{ email: user.email, name: user.displayName || "User" }],
                        subject: `[Withdrawn] Report #${report.incidentId} - ${report.title}`,
                        htmlContent: emailHtml
                    })
                });
            }

            await deleteDoc(doc(db, "incidents", withdrawalReportId));
            setReports(prev => prev.filter(r => r.id !== withdrawalReportId));

            toast.success("Report withdrawn and email sent.");
            setIsWithdrawModalOpen(false);
            setWithdrawalReportId(null);
            setWithdrawalReason("");
        } catch (error) {
            console.error("Error withdrawing report:", error);
            toast.error("Failed to withdraw report.");
        } finally {
            setIsWithdrawing(false);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status?.toLowerCase()) {
            case "open": return "text-red-400 bg-red-500/10 border-red-500/20";
            case "resolved": return "text-green-400 bg-green-500/10 border-green-500/20";
            case "in progress": return "text-yellow-400 bg-yellow-500/10 border-yellow-500/20";
            default: return "text-white/60 bg-white/5 border-white/10";
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-black flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-green-500 animate-spin" />
            </div>
        );
    }

    return (
        <div className="relative min-h-screen w-full bg-black text-white selection:bg-green-100 selection:text-green-900 pb-20">
            {/* Background Video */}
            <div className="fixed inset-0 z-0">
                <video
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-full h-full object-cover opacity-40"
                >
                    <source src="/bgvideo.mp4" type="video/mp4" />
                </video>
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/80" />
            </div>

            <div className="relative z-10 w-full px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto pt-8">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <Link href="/dashboard" className="inline-flex items-center gap-2 text-white/40 hover:text-white transition-colors mb-2 text-sm w-fit">
                            <ArrowLeft className="w-4 h-4" />
                            Back to Dashboard
                        </Link>
                        <h1 className="text-3xl font-bold text-white">Active Reports</h1>
                        <p className="text-white/60 text-sm mt-1">Manage and track all your reported incidents.</p>
                    </div>
                </div>

                {reports.length === 0 ? (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex flex-col items-center justify-center py-20 bg-black/40 backdrop-blur-xl border border-white/10 rounded-3xl text-center"
                    >
                        <div className="p-4 rounded-full bg-white/5 mb-4">
                            <CheckCircle2 className="w-10 h-10 text-green-500 alpha-80" />
                        </div>
                        <h3 className="text-xl font-semibold text-white mb-2">No Active Reports</h3>
                        <p className="text-white/40 mb-6 max-w-sm">All clear! You have no pending incidents reported.</p>
                    </motion.div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <AnimatePresence>
                            {reports.map((report) => (
                                <motion.div
                                    key={report.id}
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.9 }}
                                    className="group relative bg-black/40 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden hover:border-white/20 transition-all hover:shadow-2xl"
                                >
                                    <Link href={`/report/${report.id}`} className="block p-6 pb-16 h-full">
                                        {/* Header */}
                                        <div className="flex justify-between items-start mb-4">
                                            <div className="flex flex-col">
                                                <span className="text-xs font-mono text-white/40 mb-1">#{report.incidentId}</span>
                                                <h3 className="text-lg font-bold text-white leading-tight group-hover:text-green-400 transition-colors line-clamp-2">
                                                    {report.title}
                                                </h3>
                                            </div>
                                            <span className={`shrink-0 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border flex items-center gap-1 ${getStatusColor(report.status)}`}>
                                                {report.status}
                                            </span>
                                        </div>

                                        {/* Property Info */}
                                        <div className="flex items-center gap-2 text-white/50 text-sm mb-4">
                                            <Home className="w-4 h-4" />
                                            <span className="truncate max-w-[200px]">{report.propertySnapshot?.name || "Unknown Property"}</span>
                                        </div>

                                        {/* Date */}
                                        <div className="flex items-center gap-2 text-white/30 text-xs font-mono mb-4">
                                            <Calendar className="w-3 h-3" />
                                            <span>
                                                {report.createdAt?.seconds
                                                    ? new Date(report.createdAt.seconds * 1000).toLocaleDateString()
                                                    : "N/A"}
                                            </span>
                                        </div>
                                    </Link>

                                    {/* Footer Actions */}
                                    <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-white/5 bg-white/[0.02] flex items-center justify-between">
                                        <Link href={`/report/${report.id}`} className="text-xs font-bold text-white/60 hover:text-white transition-colors">
                                            VIEW DETAILS
                                        </Link>
                                        <button
                                            onClick={(e) => openWithdrawModal(report.id, e)}
                                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-bold border border-red-500/10 transition-colors"
                                        >
                                            <Trash2 className="w-3 h-3" />
                                            WITHDRAW
                                        </button>
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                )}
            </div>

            {/* Withdrawal Modal */}
            <AnimatePresence>
                {isWithdrawModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsWithdrawModalOpen(false)}
                            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 10 }}
                            className="relative bg-zinc-900 border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl"
                        >
                            <button
                                onClick={() => setIsWithdrawModalOpen(false)}
                                className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>

                            <h3 className="text-xl font-bold text-white mb-2">Withdraw Report</h3>
                            <p className="text-white/60 text-sm mb-6">
                                Please specify the reason for withdrawing this report. This action cannot be undone.
                            </p>

                            <textarea
                                value={withdrawalReason}
                                onChange={(e) => setWithdrawalReason(e.target.value)}
                                placeholder="E.g., Issue resolved, Duplicate report, etc."
                                className="w-full h-32 bg-black/40 border border-white/10 rounded-xl p-4 text-white placeholder:text-white/20 resize-none focus:outline-none focus:border-red-500/50 transition-colors mb-6"
                            />

                            <div className="flex items-center justify-end gap-3">
                                <button
                                    onClick={() => setIsWithdrawModalOpen(false)}
                                    className="px-4 py-2 rounded-xl text-sm font-bold text-white/60 hover:text-white hover:bg-white/5 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleConfirmWithdraw}
                                    disabled={!withdrawalReason || isWithdrawing}
                                    className="px-6 py-2 rounded-xl text-sm font-bold bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-900/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                >
                                    {isWithdrawing ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirm Withdraw"}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
