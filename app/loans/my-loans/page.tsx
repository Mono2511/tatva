"use client";

import React from "react";
import { MyLoans } from "@/components/loans/MyLoans";
import { ArrowLeft, History } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function MyLoansPage() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center py-12 px-4 relative">
      <div className="w-full max-w-2xl flex flex-col items-center gap-8">
        {/* Header */}
        <div className="w-full flex items-center justify-between">
          <button
            onClick={() => (window.location.href = "/loans")}
            className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-lg">Back</span>
          </button>

          <Button
            onClick={() => (window.location.href = "/loans/apply")}
            className="rounded-full bg-green-600 hover:bg-green-500 text-white px-6"
          >
            New Loan
          </Button>
        </div>

        {/* Title Section */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-white">My Applications</h1>
          <p className="text-zinc-400 text-lg">Track your loan requests</p>
        </div>

        {/* Main List */}
        <div className="w-full">
          <MyLoans />
        </div>
      </div>
    </div>
  );
}
