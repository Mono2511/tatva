"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Clock,
  CheckCircle,
  AlertTriangle,
  Calendar,
  Wallet,
  Percent,
  TrendingUp,
  MapPin,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { auth, db } from "@/lib/firebase";
import { collection, query, where, getDocs, orderBy } from "firebase/firestore";

interface Loan {
  id: string;
  plotName: string;
  cropType: string;
  loanAmount: number;
  interestRate: number;
  status: string;
  isUnderReview: boolean;
  createdAt: any;
  valuation: number;
}

export function MyLoans() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLoans = async () => {
      const user = auth.currentUser;
      if (!user) return;

      try {
        const q = query(
          collection(db, "loans"),
          where("userId", "==", user.uid),
          orderBy("createdAt", "desc"),
        );
        const querySnapshot = await getDocs(q);
        const loansData = querySnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Loan[];
        setLoans(loansData);
      } catch (err) {
        console.error("Error fetching loans:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchLoans();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-green-500" />
      </div>
    );
  }

  if (loans.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center bg-white/5 rounded-3xl border border-white/10">
        <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center mb-6">
          <Wallet className="w-8 h-8 text-white/60" />
        </div>
        <h3 className="text-xl font-semibold mb-2 text-white">No Loans Yet</h3>
        <p className="text-zinc-400 mb-8 max-w-xs mx-auto">
          You haven&apos;t applied for any loans yet. Start your first
          application today.
        </p>
        <button
          onClick={() => (window.location.href = "/loans/apply")}
          className="px-8 py-3 bg-green-600 hover:bg-green-500 text-white rounded-full font-medium transition-colors"
        >
          Apply Now
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {loans.map((loan, idx) => (
        <motion.div
          key={loan.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: idx * 0.05 }}
          className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-colors"
        >
          <div className="flex flex-col gap-6">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center text-green-500">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-lg text-white">
                    {loan.plotName}
                  </h4>
                  <div className="flex items-center gap-2 text-sm text-zinc-400">
                    <span className="capitalize">{loan.cropType}</span>
                    <span>•</span>
                    <span>{loan.createdAt?.toDate().toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              <div
                className={`px-4 py-1.5 rounded-full text-sm font-medium ${
                  loan.status === "approved"
                    ? "bg-green-500/20 text-green-400"
                    : "bg-amber-500/20 text-amber-400"
                }`}
              >
                {loan.isUnderReview
                  ? "Under Review"
                  : loan.status.charAt(0).toUpperCase() + loan.status.slice(1)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 pl-16">
              <div>
                <p className="text-sm text-zinc-500 mb-1">Loan Amount</p>
                <p className="text-xl font-bold text-white">
                  ₹ {loan.loanAmount.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-sm text-zinc-500 mb-1">Interest Rate</p>
                <p className="text-xl font-bold text-green-400">
                  {(loan.interestRate * 100).toFixed(1)}%
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
