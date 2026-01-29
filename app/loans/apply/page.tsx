"use client";

import React from "react";
import { LoanWizard } from "@/components/loans/LoanWizard";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ApplyLoanPage() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center py-12 px-4 relative">
      <div className="w-full max-w-4xl flex flex-col items-center gap-8">
        {/* Header */}
        <div className="w-full flex items-center justify-between">
          <button
            onClick={() => (window.location.href = "/loans")}
            className="flex items-center gap-2 text-zinc-400 hover:text-black transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-lg">Back</span>
          </button>
        </div>

        {/* Title Section */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-zinc-900">Apply for Loan</h1>
          <p className="text-zinc-500 text-lg">
            Get funding based on your land value
          </p>
        </div>

        {/* Main Component */}
        <div className="w-full">
          <LoanWizard />
        </div>
      </div>
    </div>
  );
}
