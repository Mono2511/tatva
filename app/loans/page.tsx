"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  Building2,
  Wallet,
  TrendingUp,
  ArrowRight,
  ShieldCheck,
  Globe,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LoansLandingPage() {
  const cards = [
    {
      title: "Apply for Loan",
      desc: "Initialize a new funding request based on your agricultural assets.",
      icon: Wallet,
      href: "/loans/apply",
      color: "green",
    },
    {
      title: "My Portfolio",
      desc: "Monitor status, review logic, and manage your credit history.",
      icon: TrendingUp,
      href: "/loans/my-loans",
      color: "emerald",
    },
  ];

  return (
    <div className="h-screen bg-[#0a0f0d] text-white relative overflow-hidden font-mono tracking-widest">
      {/* Background elements */}
      <div className="absolute inset-0 bg-gradient-to-tr from-[#0a0f0d] via-[#0d1411] to-emerald-950/10" />
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-green-500/5 rounded-full blur-[120px]" />

      {/* BLURRED CONTENT WRAPPER */}
      <div className="relative z-0 container mx-auto px-6 py-12 flex flex-col h-full filter blur-md opacity-50 pointer-events-none select-none">
        {/* Header */}
        <div className="flex items-center justify-between mb-24">
          <button className="group flex items-center gap-4 px-6 py-3 rounded-full bg-white/5 border border-white/10 hover:border-green-500/40 transition-all duration-500">
            <ArrowLeft className="w-4 h-4 text-green-400 group-hover:-translate-x-1 transition-transform" />
            <span className="text-sm">Back to Dashboard</span>
          </button>

          <div className="flex items-center gap-6">
            <div className="flex flex-col items-end">
              <span className="text-xs text-white/40">Service Status</span>
              <span className="text-sm text-green-400 font-medium flex items-center gap-2">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                Online & Ready
              </span>
            </div>
          </div>
        </div>

        {/* Hero */}
        <div className="max-w-4xl space-y-6 mb-24">
          <h1 className="text-6xl md:text-7xl font-light tracking-wide leading-tight">
            Farm Loans <br />
            <span className="text-green-400">Made Easy</span>
          </h1>
          <p className="text-xl text-white/60 max-w-2xl leading-relaxed">
            Get quick loans based on your land value and crop yield. Simple
            process, fair rates.
          </p>
        </div>

        {/* Options */}
        <div className="grid md:grid-cols-2 gap-8 mb-24">
          {cards.map((card, idx) => (
            <div
              key={card.title}
              className="group p-10 bg-white/[0.02] border border-white/5 hover:border-green-500/30 rounded-3xl cursor-pointer transition-all duration-700 relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-48 h-48 bg-green-500/5 rounded-full blur-3xl -mr-24 -mt-24 group-hover:bg-green-500/10 transition-colors" />

              <div className="flex flex-col h-full justify-between items-start gap-12 relative z-10">
                <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center group-hover:border-green-500/20 transition-all">
                  <card.icon className="w-8 h-8 text-white/20 group-hover:text-green-500/60 transition-colors" />
                </div>
                <div className="space-y-4">
                  <h3 className="text-3xl font-light tracking-wide">
                    {card.title}
                  </h3>
                  <p className="text-white/50 text-base leading-relaxed max-w-sm">
                    {card.desc}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-sm text-green-400/60 group-hover:text-green-400 transition-colors">
                  Get Started
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-2 transition-transform" />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 py-12 border-t border-white/5">
          {[
            { label: "Security", val: "Bank-Grade" },
            { label: "Processing", val: "12-24 Hours" },
            { label: "Transparency", val: "Full Details" },
            { label: "Verification", val: "Biometric" },
          ].map((stat) => (
            <div key={stat.label} className="space-y-2">
              <p className="text-xs text-white/40">{stat.label}</p>
              <p className="text-sm text-white/70 font-medium">{stat.val}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="absolute inset-0 z-50 flex flex-col items-center justify-center text-center px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8 }}
          className="relative"
        >
          <h2 className="text-7xl md:text-9xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white via-white/80 to-transparent  drop-shadow-2xl">
            COMING SOON
          </h2>
          <div className="absolute -inset-10 bg-green-500/20 blur-[100px] -z-10 rounded-full" />
        </motion.div>

        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          onClick={() => (window.location.href = "/dashboard")}
          className="mt-12 px-8 py-4 rounded-full bg-green-500 hover:bg-green-400 text-black font-bold tracking-wider transition-all shadow-[0_0_40px_rgba(34,197,94,0.3)] hover:shadow-[0_0_60px_rgba(34,197,94,0.5)] flex items-center gap-3"
        >
          <ArrowLeft className="w-5 h-5" />
          BACK TO DASHBOARD
        </motion.button>
      </div>
    </div>
  );
}
