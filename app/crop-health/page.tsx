"use client";

import { ArrowLeft, Activity } from "lucide-react";
import { useRouter } from "next/navigation";

export default function CropHealthPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-black text-white p-6 relative overflow-hidden">
      {/* Background Video */}

      <div className="relative z-10 max-w-7xl mx-auto flex flex-col gap-6 h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between shrink-0">
          <button
            onClick={() => router.push("/dashboard")}
            className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="uppercase tracking-widest text-xs font-bold">
              Back
            </span>
          </button>
        </div>

        {/* Iframe Container */}
        <div className="flex-1 w-full bg-zinc-900/50 backdrop-blur-md rounded-3xl border border-white/10 overflow-hidden shadow-2xl">
          <iframe
            src="https://sih-decolourizer-fqug.onrender.com/"
            className="w-full h-full border-0"
            title="Crop Health Analysis Dashboard"
            allow="camera; microphone"
          />
        </div>
      </div>
    </div>
  );
}
