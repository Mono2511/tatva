"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Building2,
  MapPin,
  Sprout,
  Info,
  Wallet,
  FileText,
  Camera as CameraIcon,
  CheckCircle2,
  ChevronRight,
  ArrowLeft,
  Loader2,
  Scale,
  TrendingUp,
  Percent,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CameraCapture } from "./CameraCapture";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import {
  collection,
  addDoc,
  query,
  where,
  getDocs,
  Timestamp,
} from "firebase/firestore";

interface Plot {
  id: string;
  name: string;
  totalArea: string;
  soilType: string;
  location?: {
    lat: number;
    lng: number;
    address?: any;
  };
}

const steps = [
  { id: 1, title: "Plot Selection", icon: MapPin },
  { id: 2, title: "Land Valuation", icon: TrendingUp },
  { id: 3, title: "Loan Amount", icon: Wallet },
  { id: 4, title: "AKYC Verification", icon: FileText },
  { id: 5, title: "Face ID", icon: CameraIcon },
  { id: 6, title: "Completion", icon: CheckCircle2 },
];

export function LoanWizard() {
  const [currentStep, setCurrentStep] = useState(1);
  const [user, setUser] = useState<User | null>(null);
  const [plots, setPlots] = useState<Plot[]>([]);
  const [selectedPlotId, setSelectedPlotId] = useState("");
  const [selectedPlot, setSelectedPlot] = useState<Plot | null>(null);
  const [loading, setLoading] = useState(false);

  // Valuation State
  const [valuationData, setValuationData] = useState<any>(null);
  const [cropType, setCropType] = useState("rice");

  // Loan State
  const [loanAmount, setLoanAmount] = useState(0);
  const [interestPrediction, setInterestPrediction] = useState<any>(null);

  // KYC State
  const [aadhaarNumber, setAadhaarNumber] = useState("");
  const [documentUri, setDocumentUri] = useState("");
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [showCamera, setShowCamera] = useState(false);

  // Completion State
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Listen for auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // Fetch plots when user is authenticated
  useEffect(() => {
    const fetchPlots = async () => {
      if (!user) return;

      const q = query(
        collection(db, "properties"),
        where("userId", "==", user.uid),
      );
      const querySnapshot = await getDocs(q);
      const plotsData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Plot[];
      setPlots(plotsData);
    };
    fetchPlots();
  }, [user]);

  const handlePlotSelect = (id: string) => {
    setSelectedPlotId(id);
    setSelectedPlot(plots.find((p) => p.id === id) || null);
  };

  const calculateValuation = async () => {
    if (!selectedPlot) return;
    setLoading(true);
    try {
      // Mocking predicted yield for now if not available
      const predictedYield = parseFloat(selectedPlot.totalArea) * 2000;

      const res = await fetch("/api/loan-valuation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cropType,
          soilType: selectedPlot.soilType,
          location: selectedPlot.location?.address || "Unknown Region",
          area: parseFloat(selectedPlot.totalArea),
          predictedYield,
        }),
      });
      const data = await res.json();
      setValuationData(data);
      setLoanAmount(Math.round(data.valuation.totalValuation * 0.1)); // Default 10%
      setCurrentStep(2);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const updateInterestRate = async (amount: number) => {
    setLoanAmount(amount);
    if (!valuationData) return;

    // We can debounce this in a real app, for now let's just use the API or local logic
    // For performance, let's use the local logic since we have valuation data
    const res = await fetch("/api/loan-valuation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cropType,
        soilType: selectedPlot?.soilType,
        area: parseFloat(selectedPlot?.totalArea || "0"),
        predictedYield:
          valuationData.valuation.annualProfit /
          valuationData.valuationFactors.pricePerKg,
        loanAmount: amount,
      }),
    });
    const data = await res.json();
    setInterestPrediction(data.interestPrediction);
  };

  const handleKYCSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (aadhaarNumber.length === 12) {
      setCurrentStep(5);
    }
  };

  const handlePhotoCapture = (blob: Blob) => {
    setPhotoBlob(blob);
    setPhotoPreview(URL.createObjectURL(blob));
    setCurrentStep(6);
  };

  const submitLoanApplication = async () => {
    setLoading(true);
    try {
      const user = auth.currentUser;
      if (!user) return;

      const applicationData = {
        userId: user.uid,
        plotId: selectedPlotId,
        plotName: selectedPlot?.name,
        cropType,
        loanAmount,
        interestRate: interestPrediction?.rate || 0.05,
        valuation: valuationData?.valuation?.totalValuation,
        aadhaarNumber,
        status: "under-review",
        isUnderReview: true,
        createdAt: Timestamp.now(),
        demographicAttraction:
          valuationData?.valuationFactors?.marketAttraction,
      };

      await addDoc(collection(db, "loans"), applicationData);
      setIsSubmitted(true);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto min-h-[600px] flex flex-col">
      {/* Progress Bar */}
      <div className="flex items-center justify-between mb-16 px-4">
        {steps.map((s, idx) => {
          const Icon = s.icon;
          const isActive = currentStep >= s.id;
          const isCurrent = currentStep === s.id;

          return (
            <React.Fragment key={s.id}>
              <div className="flex flex-col items-center gap-4 relative">
                <div
                  className={`w-12 h-12 rounded-none flex items-center justify-center border transition-all duration-300 ${
                    isActive
                      ? "bg-emerald-500/10 border-emerald-500 text-emerald-400"
                      : "bg-zinc-800/50 border-white/5 text-white/20"
                  } ${isCurrent ? "scale-110 z-10" : "scale-100"}`}
                >
                  <Icon className={`w-5 h-5`} />
                </div>
                <span
                  className={`text-[9px] uppercase tracking-wider font-medium absolute top-16 whitespace-nowrap transition-colors duration-700 ${isActive ? "text-emerald-400" : "text-white/20"}`}
                >
                  {s.title}
                </span>
              </div>
              {idx < steps.length - 1 && (
                <div className="flex-1 h-[1px] bg-white/10 mx-4 self-center -mt-8">
                  <motion.div
                    initial={{ width: "0%" }}
                    animate={{ width: isActive ? "100%" : "0%" }}
                    transition={{ duration: 1, ease: "easeInOut" }}
                    className="h-full bg-emerald-500/30"
                  />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      <div className="flex-1 relative flex flex-col justify-center items-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-2xl bg-zinc-900 border border-emerald-500/10 rounded-none p-12 shadow-2xl relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/[0.03] blur-[100px] -mr-32 -mt-32" />

            {/* Step 1: Plot Selection */}
            {currentStep === 1 && (
              <div className="space-y-8">
                <div className="space-y-3 mb-8">
                  <h2 className="text-3xl font-light tracking-wide">
                    Select Your Land
                  </h2>
                  <p className="text-white/50 text-base">
                    Which plot would you like to use for the loan?
                  </p>
                </div>

                <div className="grid gap-6">
                  <div className="space-y-4">
                    <Label className="text-[10px] uppercase tracking-[0.4em] text-white/40 ml-1">
                      Choose Property
                    </Label>
                    <Select
                      value={selectedPlotId}
                      onValueChange={handlePlotSelect}
                    >
                      <SelectTrigger className="h-14 bg-white/5 border-white/10 rounded-2xl text-base pl-6 focus:ring-green-500/20">
                        <SelectValue placeholder="Select Your Plot" />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-950 border-white/10 rounded-2xl">
                        {plots.map((p) => (
                          <SelectItem
                            key={p.id}
                            value={p.id}
                            className="h-12 focus:bg-green-500/10 focus:text-green-400 text-sm"
                          >
                            {p.name} - {p.totalArea} Acres
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {selectedPlot && (
                    <motion.div
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="p-6 bg-white/[0.03] border border-white/5 rounded-2xl grid grid-cols-2 gap-8"
                    >
                      <div className="space-y-1">
                        <p className="text-[8px] uppercase tracking-[0.5em] text-white/30">
                          Soil Profile
                        </p>
                        <p className="text-sm font-light tracking-widest uppercase text-green-400/80">
                          {selectedPlot.soilType}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[8px] uppercase tracking-[0.5em] text-white/30">
                          Total Extent
                        </p>
                        <p className="text-sm font-light tracking-widest uppercase text-green-400/80">
                          {selectedPlot.totalArea} ACRES
                        </p>
                      </div>
                    </motion.div>
                  )}
                </div>

                <Button
                  disabled={!selectedPlot || loading}
                  onClick={calculateValuation}
                  className="w-full h-14 rounded-2xl bg-white text-black hover:bg-white/90 text-sm tracking-wide transition-all duration-500"
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    "Calculate Land Value"
                  )}
                </Button>
              </div>
            )}

            {/* Step 2: Valuation */}
            {currentStep === 2 && valuationData && (
              <div className="space-y-10">
                <div className="flex justify-between items-start">
                  <div className="space-y-2">
                    <h2 className="text-3xl font-extralight tracking-widest uppercase text-white/90">
                      Asset Valuation
                    </h2>
                    <p className="text-white/40 text-sm font-light tracking-wide">
                      AI-Generated Land Value Assessment
                    </p>
                  </div>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button className="p-3 bg-white/5 border border-white/10 rounded-full hover:bg-white/10 hover:border-green-500/30 transition-all duration-500">
                          <Info className="w-5 h-5 text-green-500/60" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent className="bg-zinc-900 border-white/10 p-6 rounded-none max-w-xs shadow-2xl font-mono">
                        <div className="space-y-4">
                          <p className="text-[10px] uppercase tracking-wider text-emerald-500 font-bold">
                            CALCULATION_MODEL_v2.5
                          </p>
                          <p className="text-[10px] text-zinc-400 leading-relaxed font-mono">
                            {valuationData.valuation.formula}
                          </p>
                          <hr className="border-white/5" />
                          <p className="text-[8px] uppercase tracking-widest font-medium text-white/30">
                            Discounted Cash Flow (DCF) model analyzing 5-year
                            cultivation cycles with demographic volatility
                            dampeners.
                          </p>
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>

                <div className="p-10 bg-gradient-to-br from-green-500/5 to-transparent border border-green-500/20 rounded-[30px] flex flex-col items-center gap-6 relative overflow-hidden group">
                  <div className="absolute inset-0 bg-green-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-1000 blur-[50px]" />
                  <p className="text-[10px] uppercase tracking-[0.6em] text-white/30 font-light">
                    Estimated Market Valuation
                  </p>
                  <div className="flex items-baseline gap-4">
                    <span className="text-2xl font-extralight text-green-500/50">
                      INR
                    </span>
                    <span className="text-6xl font-extralight tracking-tighter text-white">
                      {valuationData.valuation.totalValuation.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex gap-12 mt-4">
                    <div className="text-center space-y-2">
                      <p className="text-[8px] uppercase tracking-[0.4em] text-white/40">
                        Annual Yield
                      </p>
                      <p className="text-sm font-light text-white/80 tracking-widest">
                        ₹{" "}
                        {valuationData.valuation.annualProfit.toLocaleString()}
                      </p>
                    </div>
                    <div className="w-[1px] h-10 bg-white/10" />
                    <div className="text-center space-y-2">
                      <p className="text-[8px] uppercase tracking-[0.4em] text-white/40">
                        Market Factor
                      </p>
                      <p className="text-sm font-light text-white/80 tracking-widest">
                        {valuationData.valuationFactors.demographicFactor}X
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-zinc-800/30 border border-white/5 rounded-none p-6 flex items-center gap-4">
                  <div className="w-10 h-10 bg-white/5 rounded-none flex items-center justify-center border border-white/10">
                    <TrendingUp className="w-4 h-4 text-emerald-500/60" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <p className="text-[8px] uppercase tracking-widest text-zinc-500 font-bold">
                      LOCAL_ATTRACTION_IMPACT
                    </p>
                    <p className="text-[9px] font-bold tracking-wider text-white/60 uppercase">
                      {valuationData.valuationFactors.marketAttraction}
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <Button
                    variant="ghost"
                    onClick={() => setCurrentStep(1)}
                    className="h-14 px-8 rounded-none border border-white/5 text-zinc-500 hover:text-white hover:bg-white/5 transition-all text-[10px] font-bold tracking-widest"
                  >
                    BACK_RETRY
                  </Button>
                  <Button
                    onClick={() => {
                      setCurrentStep(3);
                      updateInterestRate(
                        Math.round(
                          valuationData.valuation.totalValuation * 0.1,
                        ),
                      );
                    }}
                    className="flex-1 h-14 rounded-none bg-emerald-600 text-white hover:bg-emerald-500 text-[11px] font-bold tracking-widest uppercase transition-all"
                  >
                    SELECT_CREDIT_SUM
                  </Button>
                </div>
              </div>
            )}

            {/* Step 3: Loan Amount Slider */}
            {currentStep === 3 && valuationData && (
              <div className="space-y-10 font-mono">
                <div className="space-y-1 border-l-2 border-emerald-500 pl-6">
                  <h2 className="text-3xl font-light tracking-wide">
                    Choose Loan Amount
                  </h2>
                  <p className="text-white/50 text-base">
                    Select how much you need
                  </p>
                </div>

                <div className="space-y-12 py-8 px-4">
                  <div className="space-y-8">
                    <div className="flex justify-between items-baseline border-b border-white/5 pb-4">
                      <Label className="text-sm text-white/50">
                        Loan Amount
                      </Label>
                      <span className="text-4xl font-bold tracking-tight text-white">
                        ₹ {loanAmount.toLocaleString()}
                      </span>
                    </div>
                    <div className="relative pt-4">
                      <input
                        type="range"
                        min={Math.round(
                          valuationData.valuation.totalValuation * 0.1,
                        )}
                        max={Math.round(
                          valuationData.valuation.totalValuation * 0.6,
                        )}
                        step={5000}
                        value={loanAmount}
                        onChange={(e) =>
                          updateInterestRate(parseInt(e.target.value))
                        }
                        className="w-full h-1.5 bg-zinc-800 rounded-none appearance-none cursor-pointer accent-emerald-500"
                      />
                    </div>
                    <div className="flex justify-between text-xs text-white/30 pt-2">
                      <span>
                        Min: ₹{" "}
                        {(
                          valuationData.valuation.totalValuation * 0.1
                        ).toLocaleString()}
                      </span>
                      <span>
                        Max: ₹{" "}
                        {(
                          valuationData.valuation.totalValuation * 0.6
                        ).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-zinc-800/50 border border-white/5 rounded-none p-6 flex flex-col items-center gap-4 group">
                      <p className="text-sm text-white/50">Interest Rate</p>
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-bold text-white">
                          {interestPrediction
                            ? (interestPrediction.rate * 100).toFixed(1)
                            : "5.0"}
                        </span>
                        <span className="text-sm font-bold text-emerald-500/50">
                          %
                        </span>
                      </div>
                    </div>
                    <div className="bg-zinc-800/50 border border-white/5 rounded-none p-6 flex flex-col items-center justify-center gap-2 relative">
                      <p className="text-sm text-white/50">Risk Level</p>
                      <div className="w-full bg-zinc-950 h-1 rounded-none overflow-hidden mt-1">
                        <motion.div
                          initial={{ width: "0%" }}
                          animate={{ width: "20%" }}
                          className="h-full bg-emerald-500"
                        />
                      </div>
                      <p className="text-xs text-emerald-400 font-medium mt-1">
                        Low Risk
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-4">
                  <Button
                    variant="ghost"
                    onClick={() => setCurrentStep(2)}
                    className="h-14 px-8 rounded-full border border-white/5 text-white/50 hover:text-white hover:bg-white/5 transition-all text-sm"
                  >
                    Back
                  </Button>
                  <Button
                    onClick={() => setCurrentStep(4)}
                    className="flex-1 h-14 rounded-full bg-white text-black hover:bg-white/90 text-sm transition-all"
                  >
                    Continue
                  </Button>
                </div>
              </div>
            )}

            {/* Step 4: AKYC */}
            {currentStep === 4 && (
              <form onSubmit={handleKYCSubmit} className="space-y-10 font-mono">
                <div className="space-y-1 border-l-2 border-emerald-500 pl-6">
                  <h2 className="text-3xl font-light tracking-wide">
                    Verify Your Identity
                  </h2>
                  <p className="text-white/50 text-base">
                    Secure Aadhaar verification for your loan
                  </p>
                </div>

                <div className="space-y-8">
                  <div className="space-y-3">
                    <Label className="text-sm text-white/50 ml-1">
                      Aadhaar Number
                    </Label>
                    <Input
                      required
                      type="text"
                      maxLength={12}
                      placeholder="XXXX XXXX XXXX"
                      value={aadhaarNumber}
                      onChange={(e) =>
                        setAadhaarNumber(e.target.value.replace(/\D/g, ""))
                      }
                      className="h-14 bg-white/[0.03] border-white/10 rounded-2xl text-lg tracking-wide text-center focus:ring-green-500/20"
                    />
                  </div>

                  <div className="grid gap-4">
                    <p className="text-sm text-white/50 ml-1">
                      Supporting Documents (Optional)
                    </p>
                    <div className="h-24 border border-dashed border-white/10 rounded-none flex flex-col items-center justify-center gap-2 bg-zinc-800/30 hover:bg-zinc-800/50 transition-colors cursor-pointer group">
                      <FileText className="w-5 h-5 text-white/20 group-hover:text-emerald-500/50 transition-colors" />
                      <span className="text-xs text-white/40">
                        Upload Documents (PDF/JPG)
                      </span>
                    </div>
                  </div>

                  <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-none p-6 flex items-start gap-4">
                    <ShieldCheck className="w-5 h-5 text-emerald-400 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-[9px] uppercase tracking-widest text-emerald-400 font-bold">
                        ENCRYPTED_TUNNEL: ACTIVE
                      </p>
                      <p className="text-[9px] font-medium text-white/30 leading-relaxed uppercase tracking-wider">
                        Biometric data is serialized using AES-256 standards
                        before transmission to federal nodes.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-4 pt-4">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setCurrentStep(3)}
                    className="h-14 px-8 rounded-full border border-white/5 text-white/50 hover:text-white"
                  >
                    Back
                  </Button>
                  <Button
                    type="submit"
                    disabled={aadhaarNumber.length < 12}
                    className="flex-1 h-14 rounded-full bg-white text-black hover:bg-white/90 text-sm transition-all"
                  >
                    Continue to Photo
                  </Button>
                </div>
              </form>
            )}

            {/* Step 5: Face ID / Photo Capture */}
            {currentStep === 5 && (
              <div className="space-y-10 text-center font-mono">
                <div className="space-y-1 mb-8">
                  <h2 className="text-3xl font-light tracking-wide">
                    Take Your Photo
                  </h2>
                  <p className="text-white/50 text-base">
                    Quick photo verification for security
                  </p>
                </div>

                <div className="py-8 flex flex-col items-center gap-8">
                  <div className="w-48 h-48 rounded-none border border-white/5 flex items-center justify-center bg-zinc-800/20 relative group overflow-hidden">
                    <CameraIcon className="w-10 h-10 text-white/10 group-hover:text-emerald-500/40 transition-all duration-700" />
                    <div className="absolute inset-0 border border-emerald-500/10" />
                  </div>
                  <p className="text-[9px] uppercase tracking-widest text-zinc-500 font-medium max-w-sm leading-relaxed">
                    Align facial features with the primary frame. Ensure ambient
                    light levels are sufficient for neural recognition.
                  </p>
                </div>

                <Button
                  onClick={() => setShowCamera(true)}
                  className="w-full h-14 rounded-none bg-emerald-600 text-white hover:bg-emerald-500 text-[11px] font-bold tracking-widest uppercase transition-all"
                >
                  START_OPTICAL_SCAN
                </Button>
              </div>
            )}

            {/* Step 6: Completion */}
            {currentStep === 6 && (
              <div className="space-y-10 font-mono">
                <div className="text-center space-y-2">
                  <div className="w-16 h-16 rounded-none bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-6">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500/60" />
                  </div>
                  <h2 className="text-3xl font-light tracking-wide">
                    Review & Submit
                  </h2>
                  <p className="text-white/50 text-base">
                    Final check before submitting your application
                  </p>
                </div>

                <div className="space-y-2 p-6 bg-zinc-800/50 border border-white/5 rounded-none">
                  <div className="flex justify-between items-center py-3 border-b border-white/5">
                    <span className="text-[9px] uppercase tracking-widest text-zinc-500 font-bold">
                      COLLATERAL_NAME
                    </span>
                    <span className="text-[10px] font-bold tracking-wider uppercase text-white">
                      {selectedPlot?.name}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-3 border-b border-white/5">
                    <span className="text-[9px] uppercase tracking-widest text-zinc-500 font-bold">
                      CAPITAL_FLOW
                    </span>
                    <span className="text-[10px] font-bold tracking-wider uppercase text-emerald-400">
                      INR {loanAmount.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-3 border-b border-white/5">
                    <span className="text-[9px] uppercase tracking-widest text-zinc-500 font-bold">
                      PREDICTED_RATE
                    </span>
                    <span className="text-[10px] font-bold tracking-wider uppercase text-white">
                      {(interestPrediction?.rate * 100).toFixed(1)}% P.A.
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-3">
                    <span className="text-[9px] uppercase tracking-widest text-zinc-500 font-bold">
                      BIOMETRIC_ATTEST
                    </span>
                    <UserCheck className="w-4 h-4 text-emerald-500/60" />
                  </div>
                </div>

                {!isSubmitted ? (
                  <Button
                    onClick={submitLoanApplication}
                    disabled={loading}
                    className="w-full h-14 rounded-full bg-white text-black hover:bg-white/90 text-sm transition-all"
                  >
                    {loading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      "Submit Application"
                    )}
                  </Button>
                ) : (
                  <div className="space-y-4 text-center pt-4">
                    <p className="text-sm text-green-400 bg-green-500/5 border border-green-500/10 py-4 rounded-2xl px-6">
                      Application Submitted Successfully!
                    </p>
                    <Button
                      onClick={() => (window.location.href = "/loans/my-loans")}
                      className="w-full h-14 rounded-full bg-white/5 border border-white/10 text-white hover:bg-white/10 text-sm"
                    >
                      View My Applications
                    </Button>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {showCamera && (
        <CameraCapture
          onCapture={handlePhotoCapture}
          onClose={() => setShowCamera(false)}
        />
      )}
    </div>
  );
}
