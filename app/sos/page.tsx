"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BellRing, Check, AlertTriangle, ShieldAlert } from "lucide-react";

export default function SOSPage() {
  const [loading, setLoading] = useState(false);
  const [showPopup, setShowPopup] = useState(false);
  const [selectedDanger, setSelectedDanger] = useState<string | null>(null);
  const [response, setResponse] = useState<{
    success?: boolean;
    error?: string;
  } | null>(null);

  const dangerOptions = [
    {
      id: "Probable Fire",
      label: "Probable Fire",
      icon: "🔥",
      color: "from-orange-500 to-red-600",
    },
    {
      id: "Probable Flood",
      label: "Probable Flood",
      icon: "🌊",
      color: "from-blue-500 to-cyan-600",
    },
    {
      id: "Probable Pest",
      label: "Probable Pest",
      icon: "🦗",
      color: "from-green-500 to-emerald-600",
    },
  ];

  const handleSOSClick = () => {
    if (loading || response?.success) return;
    setShowPopup(true);
  };

  const handleConfirmSOS = async () => {
    if (!selectedDanger) return;
    setShowPopup(false);
    setLoading(true);
    setResponse(null);

    try {
      const res = await fetch("/api/send-sms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dangerType: selectedDanger }),
      });

      const data = await res.json();
      setResponse(data);
    } catch (error) {
      setResponse({ error: "Failed to send SOS" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center h-screen w-screen overflow-hidden m-0 p-0 bg-neutral-950 font-sans">
      {/* Cinematic Background Video */}
      <div className="absolute inset-0 z-0">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover opacity-50 grayscale-[30%] contrast-125 scale-105"
        >
          <source src="/bgvideo.mp4" type="video/mp4" />
        </video>
        {/* Dynamic Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-transparent to-black/90" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_transparent_0%,_rgba(0,0,0,0.8)_100%)]" />
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center w-full max-w-4xl px-4 perspective-[1000px]">
        {/* DANGER SELECTION POPUP */}
        <AnimatePresence>
          {showPopup && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="bg-neutral-900/90 border border-white/10 rounded-3xl p-8 max-w-md w-full shadow-2xl backdrop-blur-xl"
              >
                <div className="flex items-center gap-3 mb-6">
                  <ShieldAlert className="w-8 h-8 text-red-500" />
                  <h2 className="text-2xl font-bold text-white tracking-wide">
                    Specify Threat
                  </h2>
                </div>

                <div className="space-y-3 mb-8">
                  {dangerOptions.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setSelectedDanger(opt.id)}
                      className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all duration-200 group
                        ${
                          selectedDanger === opt.id
                            ? "bg-white/10 border-red-500/50 shadow-[0_0_20px_rgba(239,68,68,0.2)]"
                            : "bg-black/20 border-white/5 hover:bg-white/5 hover:border-white/10"
                        }
                      `}
                    >
                      <div className="flex items-center gap-4">
                        <span className="text-2xl">{opt.icon}</span>
                        <span
                          className={`font-semibold tracking-wide ${selectedDanger === opt.id ? "text-white" : "text-white/60 group-hover:text-white/90"}`}
                        >
                          {opt.label}
                        </span>
                      </div>
                      {selectedDanger === opt.id && (
                        <Check className="w-5 h-5 text-red-500" />
                      )}
                    </button>
                  ))}
                </div>

                <div className="flex gap-4">
                  <button
                    onClick={() => setShowPopup(false)}
                    className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 font-medium transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleConfirmSOS}
                    disabled={!selectedDanger}
                    className={`flex-1 py-3 rounded-xl font-bold tracking-wider transition-all shadow-lg
                      ${
                        selectedDanger
                          ? "bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white shadow-red-900/40"
                          : "bg-white/10 text-white/20 cursor-not-allowed"
                      }
                    `}
                  >
                    CONFIRM SOS
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* The SOS Button Container */}
        <div className="relative flex items-center justify-center py-10">
          {/* Multi-layer Pulsing Rings (Behind) */}
          {!response?.success && !loading && !showPopup && (
            <>
              {[...Array(3)].map((_, i) => (
                <motion.div
                  key={i}
                  animate={{
                    scale: [1, 2.5],
                    opacity: [0.6 - i * 0.1, 0],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    delay: i * 0.4,
                    ease: "easeOut",
                  }}
                  className="absolute rounded-full border border-red-500/30 w-64 h-64 shadow-[0_0_30px_rgba(239,68,68,0.2)]"
                />
              ))}
            </>
          )}

          {/* 3D Button Mechanism */}
          <motion.button
            onClick={handleSOSClick}
            whileHover={{ scale: 1.02, translateY: -5 }}
            whileTap={{ scale: 0.95, translateY: 5 }}
            disabled={loading || Boolean(response?.success)}
            className={`
              relative group isolate w-64 h-64 rounded-full
              flex flex-col items-center justify-center
              transition-all duration-300
              ${response?.success ? "cursor-default" : "cursor-pointer"}
            `}
          >
            {/* Button Shadow/Glow Layer */}
            <div
              className={`
              absolute inset-0 rounded-full blur-2xl transition-all duration-500
              ${
                response?.success
                  ? "bg-green-500/40"
                  : loading
                    ? "bg-amber-500/40 animate-pulse"
                    : "bg-red-600/50 group-hover:bg-red-500/60 animate-pulse-slow"
              }
            `}
            />

            {/* Main Button Body - 3D Glassmorphism */}
            <div
              className={`
              absolute inset-0 rounded-full border-4 shadow-2xl overflow-hidden
              bg-gradient-to-b backdrop-blur-xl
              ${
                response?.success
                  ? "from-green-600 to-green-800 border-green-400 shadow-[0_10px_40px_rgba(34,197,94,0.5)]"
                  : "from-red-600 to-red-900 border-red-500 shadow-[0_15px_50px_rgba(185,28,28,0.6)]"
              }
              group-active:shadow-[inset_0_5px_20px_rgba(0,0,0,0.5)]
              group-active:translate-y-1
            `}
            >
              {/* Glossy Reflection */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-1/2 bg-gradient-to-b from-white/20 to-transparent rounded-full opacity-60 pointer-events-none" />

              {/* Inner Texture */}
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10 mix-blend-overlay" />
            </div>

            {/* Content Content - Floats above button body */}
            <div className="relative z-20 flex flex-col items-center gap-2 drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
              <AnimatePresence mode="wait">
                {loading ? (
                  <motion.div
                    key="loading"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="flex flex-col items-center"
                  >
                    <motion.div
                      animate={{ rotate: [0, 15, -15, 10, -10, 0] }}
                      transition={{
                        duration: 0.5,
                        repeat: Infinity,
                        repeatDelay: 1,
                      }}
                    >
                      <BellRing className="w-20 h-20 text-white" />
                    </motion.div>
                    <span className="text-white/90 text-sm font-bold tracking-[0.3em] uppercase mt-2">
                      Connecting
                    </span>
                  </motion.div>
                ) : response?.success ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center"
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1.2, rotate: 360 }}
                      transition={{
                        type: "spring",
                        stiffness: 200,
                        damping: 10,
                      }}
                    >
                      <Check className="w-24 h-24 text-white" />
                    </motion.div>
                    <span className="text-white text-lg font-black tracking-wider mt-1">
                      HELP SENT
                    </span>
                  </motion.div>
                ) : (
                  <motion.div
                    key="idle"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col items-center group-hover:scale-105 transition-transform duration-300"
                  >
                    <span className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-red-100 drop-shadow-xl">
                      SOS
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.button>
        </div>

        {/* Dynamic Status Banner */}
        <AnimatePresence>
          {response?.error && (
            <motion.div
              initial={{ opacity: 0, y: 50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="mt-10 mx-auto max-w-sm w-full bg-red-950/90 border border-red-500/50 text-red-100 p-4 rounded-xl shadow-2xl flex items-center justify-center gap-3 backdrop-blur-xl"
            >
              <AlertTriangle className="w-6 h-6 text-red-500 animate-bounce" />
              <span className="font-bold tracking-wide text-sm">
                {response.error}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
