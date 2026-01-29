"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Camera,
  Upload,
  X,
  Sparkles,
  Loader2,
  Sprout,
  RefreshCcw,
  ArrowLeft,
  Droplets,
  CloudSun,
  Layers,
  Calendar,
  AlertTriangle,
  Target,
  Info,
  CheckCircle2,
  Download,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import jsPDF from "jspdf";
import { useTranslate } from "@/lib/hooks/use-translate";
import { onAuthStateChanged } from "firebase/auth";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import dynamic from "next/dynamic";
import { db, auth } from "@/lib/firebase";
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  arrayUnion,
  Timestamp,
} from "firebase/firestore";

const YieldMap = dynamic(() => import("@/components/YieldMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[300px] flex flex-col items-center justify-center bg-white/5 rounded-2xl">
      <Loader2 className="w-8 h-8 animate-spin text-green-500 mb-2" />
      <p className="text-white/40 text-xs">Loading Map...</p>
    </div>
  ),
});

interface ProductionLocation {
  lat: number;
  lng: number;
  city: string;
  state: string;
}

interface AnalysisResult {
  name: string;
  scientificName: string;
  overview: string;
  harvesting: {
    steps: string[];
    bestTime: string;
    method: string;
  };
  yield: {
    regions: string;
    expectations: string;
  };
  requirements: {
    hydration: string;
    weather: string;
    soil: string;
  };
  seasonal: {
    plantingSeason: string;
    growthSeason: string;
    advantages: string[];
  };
  risks: {
    pests: string[];
    weatherRisks: string[];
    challenges: string[];
  };

  summary: string;
}

const steps = [
  { id: 1, title: "Upload Image" },
  { id: 2, title: "Analysis Setup" },
];

function AIAnalyzePage() {
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(
    null,
  );
  const [responseLanguage, setResponseLanguage] = useState<
    "en" | "hi" | "bn" | "gu" | ""
  >("");
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1); // 1 = upload image, 2 = language & submit
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const router = useRouter();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Map State
  const [locations, setLocations] = useState<ProductionLocation[]>([]);
  const [mapLoading, setMapLoading] = useState(false);
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  // Translation hooks
  const aiCropInsights = useTranslate("AI Crop Insights");
  const camera = useTranslate("Camera");
  const upload = useTranslate("Upload");
  const analyzing = useTranslate("Analyzing...");
  const identifyCrop = useTranslate("Identify Crop");
  const discard = useTranslate("Discard");
  const responseLanguageLabel = useTranslate("Response Language");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.push("/auth");
      } else {
        setIsAuthLoading(false);
      }
    });

    return () => {
      unsubscribe();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, [router]);

  useEffect(() => {
    if (analysisResult?.name) {
      fetchProductionRegions(analysisResult.name);
    }
  }, [analysisResult?.name]);

  const getUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => console.error("Location error:", error),
      );
    }
  };

  const fetchProductionRegions = async (cropName: string) => {
    const user = auth.currentUser;
    if (!user) return;

    setMapLoading(true);
    setLocations([]);

    try {
      // 1. Check Global Firestore Cache First
      const normalizedCrop = cropName.toLowerCase().trim();
      // Simple normalization to handle "Tomato (Scientific Name)" -> "tomato"
      const simpleCropName = normalizedCrop
        .split(" ")[0]
        .replace(/[^a-z]/g, "");

      const cacheRef = doc(db, "crop_production_cache", simpleCropName);

      try {
        const cacheSnap = await getDoc(cacheRef);
        if (cacheSnap.exists()) {
          console.log(`[Cache Hit] Serving locations for ${simpleCropName}`);
          setLocations(cacheSnap.data().locations);
          setMapLoading(false);
          return;
        }
      } catch (e) {
        console.warn("Cache lookup failed", e);
      }

      // 2. API Call (Skipping strict rate limit for analysis page smoothness, or use same pattern)
      // Let's use the same API endpoint.
      const response = await fetch("/api/map-yield", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Send simple name to ensure matches
        body: JSON.stringify({
          crop: simpleCropName,
          userId: user.uid,
        }),
      });

      if (!response.ok) {
        // If API fails, just show nothing, don't break the page
        console.error("Map API failed");
        setMapLoading(false);
        return;
      }

      const data: ProductionLocation[] = await response.json();
      if (Array.isArray(data) && data.length > 0) {
        setLocations(data);

        // Save to cache
        try {
          await setDoc(cacheRef, {
            crop: simpleCropName,
            displayName: cropName,
            locations: data,
            updatedAt: serverTimestamp(),
          });
        } catch (e) {
          console.warn("Cache save failed", e);
        }
      }
    } catch (err) {
      console.error("Fetch regions error:", err);
    } finally {
      setMapLoading(false);
    }
  };

  useEffect(() => {
    getUserLocation();
  }, []);

  const handleSpeak = async () => {
    if (!analysisResult) return;

    if (isSpeaking) {
      audioRef.current?.pause();
      setIsSpeaking(false);
      return;
    }

    setIsAudioLoading(true);
    try {
      // Use the pre-generated summary for smooth narration
      const textToSpeak =
        analysisResult.summary ||
        `${analysisResult.name}. ${analysisResult.overview}`;

      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: textToSpeak,
          // Use standard male voice
          voiceId: "pNInz6obpgDQGcFigJXP",
        }),
      });

      if (!response.ok) throw new Error("TTS failed");

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      if (audioRef.current) {
        audioRef.current.src = url;
      } else {
        audioRef.current = new Audio(url);
      }

      audioRef.current.onended = () => setIsSpeaking(false);
      audioRef.current.play();
      setIsSpeaking(true);
    } catch (err) {
      console.error("TTS Error:", err);
      toast.error("Failed to play audio");
    } finally {
      setIsAudioLoading(false);
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setIsCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 100);
    } catch (err) {
      console.error("Camera Error:", err);
      toast.error("Unable to access camera.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");

    if (context) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageUrl = canvas.toDataURL("image/jpeg");
      setCapturedImage(imageUrl);
      setCurrentStep(2); // Auto-advance to step 2
      stopCamera();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCapturedImage(reader.result as string);
        setCurrentStep(2); // Auto-advance to step 2
      };
      reader.readAsDataURL(file);
    }
  };

  const runAnalysis = async () => {
    if (!capturedImage) return;
    setIsAnalyzing(true);
    setAnalysisResult(null);

    const performAnalysis = async () => {
      // Convert base64 to blob
      const response = await fetch(capturedImage);
      const blob = await response.blob();

      const formData = new FormData();
      formData.append("image", blob, "captured-crop.jpg");
      formData.append("language", responseLanguage);

      const apiResponse = await fetch("/api/analyze-crop", {
        method: "POST",
        body: formData,
      });

      if (!apiResponse.ok) {
        const errorData = await apiResponse.json();
        throw new Error(errorData.error || "Analysis failed");
      }

      return await apiResponse.json();
    };

    toast
      .promise(performAnalysis(), {
        pending: "Analyzing crop bundle...",
        success: "Analysis completed successfully!",
        error: {
          render({ data }: any) {
            return `Analysis failed: ${data?.message || "Unknown error"}`;
          },
        },
      })
      .then((result) => {
        setAnalysisResult(result);
      })
      .catch((err) => {
        console.error("Analysis Error:", err);
      })
      .finally(() => {
        setIsAnalyzing(false);
      });
  };

  const exportToPDF = async () => {
    if (!analysisResult || !capturedImage) return;

    const pdf = new jsPDF("p", "mm", "a4");
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 15;
    let yPosition = margin;

    const languageFontMap: Record<string, { url: string; name: string }> = {
      hi: {
        url: "https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@master/hinted/ttf/NotoSansDevanagari/NotoSansDevanagari-Regular.ttf",
        name: "NotoSansDevanagari",
      },
      bn: {
        url: "https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@master/hinted/ttf/NotoSansBengali/NotoSansBengali-Regular.ttf",
        name: "NotoSansBengali",
      },
      gu: {
        url: "https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@master/hinted/ttf/NotoSansGujarati/NotoSansGujarati-Regular.ttf",
        name: "NotoSansGujarati",
      },
    };

    let currentFont = "helvetica";
    const langInfo = languageFontMap[responseLanguage];

    if (langInfo) {
      try {
        const fontResponse = await fetch(langInfo.url);
        const buffer = await fontResponse.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        let binary = "";
        for (let i = 0; i < bytes.length; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64 = btoa(binary);

        pdf.addFileToVFS(`${langInfo.name}.ttf`, base64);
        // Registering font with Unicode support and Identity-H encoding
        pdf.addFont(
          `${langInfo.name}.ttf`,
          langInfo.name,
          "normal",
          "Identity-H",
        );
        currentFont = langInfo.name;
      } catch (err) {
        console.error("Error loading font:", err);
      }
    }

    // Helper function to add text with wrapping
    const addText = (
      text: string,
      fontSize: number,
      isBold: boolean = false,
      color: number[] = [255, 255, 255],
    ) => {
      pdf.setFontSize(fontSize);
      if (currentFont !== "helvetica") {
        pdf.setFont(currentFont, "normal");
      } else {
        pdf.setFont("helvetica", isBold ? "bold" : "normal");
      }
      pdf.setTextColor(color[0], color[1], color[2]);

      // Using pdf.text with maxWidth is much safer for Unicode wrapping than splitTextToSize
      const maxWidth = pageWidth - 2 * margin;
      const textLines = pdf.splitTextToSize(text, maxWidth);

      textLines.forEach((line: string) => {
        if (yPosition > pageHeight - margin) {
          pdf.addPage();
          pdf.setFillColor(0, 0, 0);
          pdf.rect(0, 0, pageWidth, pageHeight, "F");
          yPosition = margin;
        }
        // Use { charSpace: ... } or other options if needed to fix spacing
        pdf.text(line, margin, yPosition);
        yPosition += fontSize * 0.6; // Slightly more spacing for Indic scripts
      });
    };

    // Background color
    pdf.setFillColor(0, 0, 0);
    pdf.rect(0, 0, pageWidth, pageHeight, "F");

    // Header
    pdf.setFillColor(34, 197, 94, 0.1);
    pdf.rect(0, 0, pageWidth, 30, "F");
    addText("Tatva - Crop Analysis Report", 20, true, [74, 222, 128]);
    yPosition += 10;

    // Add image
    try {
      const imgData = capturedImage;
      const imgWidth = 80;
      const imgHeight = 60;
      const imgX = (pageWidth - imgWidth) / 2;
      pdf.addImage(imgData, "JPEG", imgX, yPosition, imgWidth, imgHeight);
      yPosition += imgHeight + 10;
    } catch (err) {
      console.error("Error adding image to PDF:", err);
    }

    // Crop Name
    addText(`Crop: ${analysisResult.name}`, 16, true, [255, 255, 255]);
    yPosition += 2;
    addText(
      `Scientific Name: ${analysisResult.scientificName}`,
      12,
      false,
      [74, 222, 128],
    );
    yPosition += 8;

    // Overview
    pdf.setDrawColor(74, 222, 128);
    pdf.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 5;
    addText("Overview", 14, true, [74, 222, 128]);
    yPosition += 2;
    addText(analysisResult.overview, 10, false, [200, 200, 200]);
    yPosition += 8;

    // Requirements
    pdf.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 5;
    addText("Requirements", 14, true, [74, 222, 128]);
    yPosition += 2;
    addText(
      `Hydration: ${analysisResult.requirements.hydration}`,
      10,
      false,
      [200, 200, 200],
    );
    yPosition += 2;
    addText(
      `Weather: ${analysisResult.requirements.weather}`,
      10,
      false,
      [200, 200, 200],
    );
    yPosition += 2;
    addText(
      `Soil: ${analysisResult.requirements.soil}`,
      10,
      false,
      [200, 200, 200],
    );
    yPosition += 8;

    // Harvesting
    pdf.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 5;
    addText("Harvesting", 14, true, [74, 222, 128]);
    yPosition += 2;
    addText(
      `Best Time: ${analysisResult.harvesting.bestTime}`,
      10,
      false,
      [200, 200, 200],
    );
    yPosition += 2;
    addText(
      `Method: ${analysisResult.harvesting.method}`,
      10,
      false,
      [200, 200, 200],
    );
    yPosition += 2;
    addText("Steps:", 11, true, [255, 255, 255]);
    yPosition += 2;
    analysisResult.harvesting.steps.forEach((step, i) => {
      addText(`${i + 1}. ${step}`, 10, false, [200, 200, 200]);
      yPosition += 2;
    });
    yPosition += 6;

    // Growth
    if (yPosition > pageHeight - 60) {
      pdf.addPage();
      pdf.setFillColor(0, 0, 0);
      pdf.rect(0, 0, pageWidth, pageHeight, "F");
      yPosition = margin;
    }
    pdf.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 5;
    addText("Seasonal Growth", 14, true, [74, 222, 128]);
    yPosition += 2;
    addText(
      `Planting Season: ${analysisResult.seasonal.plantingSeason}`,
      10,
      false,
      [200, 200, 200],
    );
    yPosition += 2;
    addText(
      `Growth Season: ${analysisResult.seasonal.growthSeason}`,
      10,
      false,
      [200, 200, 200],
    );
    yPosition += 2;
    addText("Advantages:", 11, true, [255, 255, 255]);
    yPosition += 2;
    analysisResult.seasonal.advantages.forEach((adv) => {
      addText(`• ${adv}`, 10, false, [200, 200, 200]);
      yPosition += 2;
    });
    yPosition += 6;

    // Risks
    if (yPosition > pageHeight - 60) {
      pdf.addPage();
      pdf.setFillColor(0, 0, 0);
      pdf.rect(0, 0, pageWidth, pageHeight, "F");
      yPosition = margin;
    }
    pdf.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 5;
    addText("Risk Factors", 14, true, [239, 68, 68]);
    yPosition += 2;
    addText("Common Pests:", 11, true, [255, 255, 255]);
    yPosition += 2;
    addText(analysisResult.risks.pests.join(", "), 10, false, [200, 200, 200]);
    yPosition += 4;
    addText("Weather Risks:", 11, true, [255, 255, 255]);
    yPosition += 2;
    addText(
      analysisResult.risks.weatherRisks.join(", "),
      10,
      false,
      [200, 200, 200],
    );
    yPosition += 4;
    addText("Challenges:", 11, true, [255, 255, 255]);
    yPosition += 2;
    addText(
      analysisResult.risks.challenges.join(", "),
      10,
      false,
      [200, 200, 200],
    );

    // Save PDF
    const fileName = `${analysisResult.name.replace(/\s+/g, "_")}_Analysis_Report.pdf`;
    pdf.save(fileName);
  };

  if (isAuthLoading) {
    return (
      <div className="h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-green-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-screen bg-black text-white selection:bg-green-500/30 relative overflow-hidden">
      {/* Background Video */}
      <div className="absolute inset-0 z-0">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover opacity-60 mix-blend-screen"
        >
          <source src="/bgvideo.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-br from-black via-black/50 to-emerald-950/20" />
      </div>

      {/* Ambient Background Effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-1">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-green-500/3 rounded-full blur-3xl animate-pulse" />
        <div
          className="absolute bottom-0 right-1/4 w-96 h-96 bg-emerald-500/3 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: "1s" }}
        />
      </div>

      {/* Custom Scrollbar */}
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.1);
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(34, 197, 94, 0.2);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(34, 197, 94, 0.4);
        }
      `}</style>

      <div className="relative z-10 h-full flex flex-col container max-w-7xl mx-auto px-6 py-3">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <button className="group relative flex items-center gap-3 px-6 py-2.5 rounded-full bg-white/[0.03] backdrop-blur-md border border-white/10 hover:border-green-500/40 hover:bg-green-500/5 transition-all duration-500 shadow-2xl hover:shadow-green-500/10">
            <div className="absolute inset-0 bg-gradient-to-r from-green-500/0 via-green-500/10 to-green-500/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
            <ArrowLeft className="relative w-4 h-4 text-green-400 group-hover:-translate-x-1 transition-transform" />
            <span className="relative text-xs font-bold uppercase tracking-[0.2em] text-white">
              Back to <span className="text-green-400">Dashboard</span>
            </span>
          </button>
        </div>

        {/* Title Section */}
        <div className="text-center mb-4">
          <h1 className="text-4xl md:text-5xl font-extralight mb-2 tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-white via-white to-white leading-tight">
            {aiCropInsights}
          </h1>
        </div>

        {/* Main Content Area - Flexible and Scrollable */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {!analysisResult ? (
            <div className="flex flex-col items-center justify-start py-10 min-h-[60vh]">
              {/* Step Indicator */}
              <div className="flex items-center gap-4 mb-10 w-full max-w-2xl justify-center">
                {steps.map((s, i) => (
                  <div key={s.id} className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-500 ${
                        currentStep >= s.id
                          ? "bg-green-500 text-black border-green-500 shadow-lg shadow-green-500/20"
                          : "bg-transparent text-white/30 border-white/10"
                      }`}
                    >
                      {currentStep > s.id ? (
                        <CheckCircle2 className="w-6 h-6" />
                      ) : (
                        <span className="text-sm font-bold">{s.id}</span>
                      )}
                    </div>
                    {/* Step Title for larger screens */}
                    <span
                      className={`hidden md:block text-sm font-medium ${currentStep >= s.id ? "text-white" : "text-white/30"}`}
                    >
                      {s.title}
                    </span>

                    {i < steps.length - 1 && (
                      <div
                        className={`w-12 h-1 rounded-full transition-all duration-500 mx-2 ${
                          currentStep > s.id ? "bg-green-500" : "bg-white/10"
                        }`}
                      />
                    )}
                  </div>
                ))}
              </div>

              <motion.div
                key={currentStep}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="w-full max-w-5xl backdrop-blur-2xl bg-white/[0.02] border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl"
              >
                {/* STEP 1: Image Upload */}
                {currentStep === 1 && (
                  <div className="space-y-8">
                    {!isCameraOpen && (
                      <div className="text-center space-y-2">
                        <h2 className="text-2xl font-light text-white">
                          Upload Crop Image
                        </h2>
                        <p className="text-white/40">
                          Capture or upload a photo to identify your crop
                        </p>
                      </div>
                    )}

                    {isCameraOpen ? (
                      <div className="relative aspect-video max-w-4xl mx-auto bg-black rounded-2xl overflow-hidden border border-white/20 shadow-2xl">
                        <video
                          ref={videoRef}
                          autoPlay
                          playsInline
                          muted
                          className="w-full h-full object-cover"
                        />
                        <canvas ref={canvasRef} className="hidden" />

                        <div className="absolute bottom-6 left-0 right-0 flex items-center justify-center gap-6">
                          <button
                            onClick={stopCamera}
                            className="p-3 rounded-full bg-black/50 backdrop-blur-xl border border-white/20 hover:bg-red-500/80 hover:border-red-500 transition-all group"
                          >
                            <X className="w-5 h-5 text-white group-hover:text-white transition-colors" />
                          </button>
                          <button
                            onClick={capturePhoto}
                            className="relative p-1 rounded-full border-4 border-white/30 hover:border-white transition-all"
                          >
                            <div className="w-14 h-14 rounded-full bg-white active:scale-90 transition-transform shadow-lg" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <button
                          onClick={startCamera}
                          className="group relative h-72 bg-gradient-to-br from-white/[0.03] to-transparent border border-white/10 rounded-3xl flex flex-col items-center justify-center gap-6 hover:border-green-500/40 hover:bg-green-500/5 transition-all duration-500 overflow-hidden"
                        >
                          <div className="absolute inset-0 bg-gradient-to-br from-green-500/0 to-green-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                          <div className="relative w-16 h-16 rounded-2xl bg-green-500/10 flex items-center justify-center text-green-400 group-hover:scale-110 transition-transform duration-500">
                            <Camera className="w-8 h-8" />
                          </div>
                          <div className="relative text-center">
                            <p className="text-2xl font-light tracking-wide mb-1">
                              {camera}
                            </p>
                            <p className="text-white/40 text-xs tracking-wider uppercase">
                              Live Capture
                            </p>
                          </div>
                        </button>

                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="group relative h-72 bg-gradient-to-br from-white/[0.03] to-transparent border border-white/10 rounded-3xl flex flex-col items-center justify-center gap-6 hover:border-emerald-500/40 hover:bg-emerald-500/5 transition-all duration-500 overflow-hidden"
                        >
                          <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileUpload}
                            accept="image/*"
                            className="hidden"
                          />
                          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/0 to-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                          <div className="relative w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform duration-500">
                            <Upload className="w-8 h-8" />
                          </div>
                          <div className="relative text-center">
                            <p className="text-2xl font-light tracking-wide mb-1">
                              {upload}
                            </p>
                            <p className="text-white/40 text-xs tracking-wider uppercase">
                              From Device
                            </p>
                          </div>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* STEP 2: Language Selection & Submit */}
                {currentStep === 2 && capturedImage && (
                  <div className="space-y-8">
                    <div className="text-center space-y-2">
                      <h2 className="text-2xl font-light text-white">
                        Analysis Setup
                      </h2>
                      <p className="text-white/40">
                        Select language and start analysis
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      {/* Image Preview Side */}
                      <div className="relative aspect-video rounded-3xl overflow-hidden border border-white/20 shadow-2xl group">
                        <img
                          src={capturedImage}
                          className="w-full h-full object-cover"
                          alt="Captured Sample"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-6">
                          <button
                            onClick={() => {
                              setCapturedImage(null);
                              setCurrentStep(1);
                            }}
                            className="px-6 py-2 bg-white/10 backdrop-blur-md rounded-full text-white text-sm font-medium hover:bg-white/20 transition-all border border-white/20"
                          >
                            Change Image
                          </button>
                        </div>
                      </div>

                      {/* Controls Side */}
                      <div className="flex flex-col justify-center space-y-6">
                        <div className="space-y-3">
                          <label className="text-sm font-medium text-white/50 uppercase tracking-wider pl-1">
                            {responseLanguageLabel}
                          </label>
                          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-2 relative overflow-hidden">
                            <select
                              value={responseLanguage}
                              onChange={(e) =>
                                setResponseLanguage(
                                  e.target.value as
                                    | "en"
                                    | "hi"
                                    | "bn"
                                    | "gu"
                                    | "",
                                )
                              }
                              className="w-full bg-transparent border-none text-white rounded-xl px-4 py-4 focus:outline-none focus:ring-0 text-lg appearance-none cursor-pointer relative z-10"
                            >
                              <option
                                value=""
                                disabled
                                className="bg-zinc-900 text-white/50"
                              >
                                Select Language...
                              </option>
                              <option value="en" className="bg-zinc-900">
                                English
                              </option>
                              <option value="hi" className="bg-zinc-900">
                                हिन्दी (Hindi)
                              </option>
                              <option value="bn" className="bg-zinc-900">
                                বাংলা (Bengali)
                              </option>
                              <option value="gu" className="bg-zinc-900">
                                ગુજરાતી (Gujarati)
                              </option>
                            </select>
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none z-0">
                              <RefreshCcw className="w-4 h-4 text-white/30 rotate-90" />
                            </div>
                          </div>
                        </div>

                        <div className="pt-4">
                          {responseLanguage !== "" ? (
                            <button
                              onClick={runAnalysis}
                              disabled={isAnalyzing}
                              className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white py-5 rounded-2xl flex items-center justify-center gap-3 transition-all hover:shadow-lg hover:shadow-green-500/20 hover:-translate-y-0.5"
                            >
                              {isAnalyzing ? (
                                <>
                                  <Loader2 className="w-6 h-6 animate-spin" />
                                  <span className="text-lg font-medium">
                                    {analyzing}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <span className="text-lg font-medium">
                                    Start Analysis
                                  </span>
                                </>
                              )}
                            </button>
                          ) : (
                            <div className="w-full bg-white/5 border border-white/10 text-white/30 py-5 rounded-2xl flex items-center justify-center gap-3 cursor-not-allowed">
                              <span className="text-lg font-medium">
                                Select language to continue
                              </span>
                            </div>
                          )}

                          <p className="text-center text-white/20 text-xs mt-4">
                            AI models may produce inaccurate results. Verify
                            with experts.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            </div>
          ) : (
            <div className="flex flex-col">
              <div className="backdrop-blur-2xl bg-white/[0.02] border border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
                {/* Results Header */}
                <div className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 border-b border-white/10 px-4 py-3 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-green-500/20 border border-green-500/30 flex items-center justify-center text-green-400 shadow-lg shadow-green-500/20">
                      <Sprout className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-light tracking-tight text-white">
                        {analysisResult.name}
                      </h2>
                      <p className="text-sm text-green-400 italic">
                        {analysisResult.scientificName}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleSpeak}
                      disabled={isAudioLoading}
                      className="group p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 hover:border-white/40 transition-all disabled:opacity-50"
                      title={isSpeaking ? "Stop" : "Listen"}
                    >
                      {isAudioLoading ? (
                        <Loader2 className="w-5 h-5 text-white animate-spin" />
                      ) : isSpeaking ? (
                        <VolumeX className="w-5 h-5 text-white group-hover:text-green-400" />
                      ) : (
                        <Volume2 className="w-5 h-5 text-white group-hover:text-green-400" />
                      )}
                    </button>
                    <button
                      onClick={exportToPDF}
                      className="group p-2.5 rounded-xl bg-green-500/10 hover:bg-green-500/20 border border-green-500/20 hover:border-green-500/40 transition-all"
                      title="Export to PDF"
                    >
                      <Download className="w-5 h-5 text-green-400 group-hover:text-green-300 transition-colors" />
                    </button>
                    <button
                      onClick={() => setAnalysisResult(null)}
                      className="group p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all"
                    >
                      <RefreshCcw className="w-5 h-5 text-white group-hover:text-white transition-colors group-hover:rotate-180 duration-500" />
                    </button>
                  </div>
                </div>

                {/* Tabbed Content Container - Granular Tabs to prevent scrolling */}
                <Tabs defaultValue="overview" className="flex flex-col h-full">
                  <div className="px-4 py-1.5 border-b border-white/5 bg-white/[0.01]">
                    <TabsList className="bg-transparent gap-1 h-10 p-0 justify-start w-full overflow-x-auto no-scrollbar">
                      <TabsTrigger
                        value="overview"
                        className="data-[state=active]:bg-green-500/10 data-[state=active]:text-green-400 border border-transparent data-[state=active]:border-green-500/20 px-3 py-1.5 rounded-lg transition-all text-xs uppercase tracking-wider"
                      >
                        Overview
                      </TabsTrigger>
                      <TabsTrigger
                        value="conditions"
                        className="data-[state=active]:bg-green-500/10 data-[state=active]:text-green-400 border border-transparent data-[state=active]:border-green-500/20 px-3 py-1.5 rounded-lg transition-all text-xs uppercase tracking-wider"
                      >
                        Conditions
                      </TabsTrigger>
                      <TabsTrigger
                        value="lifecycle"
                        className="data-[state=active]:bg-green-500/10 data-[state=active]:text-green-400 border border-transparent data-[state=active]:border-green-500/20 px-3 py-1.5 rounded-lg transition-all text-xs uppercase tracking-wider"
                      >
                        Lifecycle
                      </TabsTrigger>
                      <TabsTrigger
                        value="harvest"
                        className="data-[state=active]:bg-green-500/10 data-[state=active]:text-green-400 border border-transparent data-[state=active]:border-green-500/20 px-3 py-1.5 rounded-lg transition-all text-xs uppercase tracking-wider"
                      >
                        Harvest
                      </TabsTrigger>
                      <TabsTrigger
                        value="yield"
                        className="data-[state=active]:bg-green-500/10 data-[state=active]:text-green-400 border border-transparent data-[state=active]:border-green-500/20 px-3 py-1.5 rounded-lg transition-all text-xs uppercase tracking-wider"
                      >
                        Yield
                      </TabsTrigger>
                      <TabsTrigger
                        value="risks"
                        className="data-[state=active]:bg-green-500/10 data-[state=active]:text-green-400 border border-transparent data-[state=active]:border-green-500/20 px-3 py-1.5 rounded-lg transition-all text-xs uppercase tracking-wider"
                      >
                        Risks
                      </TabsTrigger>
                    </TabsList>
                  </div>

                  <div className="flex-1 overflow-hidden">
                    {/* OVERVIEW TAB */}
                    <TabsContent
                      value="overview"
                      className="m-0 p-6 h-full overflow-y-auto custom-scrollbar focus-visible:outline-none"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 h-full">
                        <div className="md:col-span-5 h-[300px] md:h-auto">
                          <div className="relative h-full w-full rounded-2xl overflow-hidden border border-white/20 shadow-xl">
                            <img
                              src={capturedImage!}
                              className="w-full h-full object-cover"
                              alt="Sample"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                            <div className="absolute bottom-6 left-6 right-6">
                              <h3 className="text-3xl font-light text-white mb-1">
                                {analysisResult.name}
                              </h3>
                              <p className="text-sm text-green-400 italic">
                                {analysisResult.scientificName}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="md:col-span-7 space-y-6">
                          <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6">
                            <h3 className="text-xs text-white/40 uppercase tracking-widest mb-4 flex items-center gap-2">
                              <Info className="w-4 h-4 text-green-500" />{" "}
                              Analysis Summary
                            </h3>
                            <p className="text-lg text-white/90 leading-relaxed font-light">
                              {analysisResult.overview}
                            </p>
                          </div>
                        </div>
                      </div>
                    </TabsContent>

                    {/* CONDITIONS TAB */}
                    <TabsContent
                      value="conditions"
                      className="m-0 p-6 h-full overflow-y-auto custom-scrollbar focus-visible:outline-none"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 h-full content-start">
                        <div className="bg-gradient-to-br from-blue-500/10 to-transparent border border-blue-500/20 rounded-2xl p-6 text-center hover:bg-blue-500/5 transition-colors">
                          <div className="w-12 h-12 bg-blue-500/20 rounded-full flex items-center justify-center text-blue-400 mx-auto mb-4">
                            <Droplets className="w-6 h-6" />
                          </div>
                          <h4 className="text-sm text-white/60 uppercase tracking-wider mb-2">
                            Water
                          </h4>
                          <p className="text-white font-medium">
                            {analysisResult.requirements.hydration}
                          </p>
                        </div>
                        <div className="bg-gradient-to-br from-orange-500/10 to-transparent border border-orange-500/20 rounded-2xl p-6 text-center hover:bg-orange-500/5 transition-colors">
                          <div className="w-12 h-12 bg-orange-500/20 rounded-full flex items-center justify-center text-orange-400 mx-auto mb-4">
                            <CloudSun className="w-6 h-6" />
                          </div>
                          <h4 className="text-sm text-white/60 uppercase tracking-wider mb-2">
                            Climate
                          </h4>
                          <p className="text-white font-medium">
                            {analysisResult.requirements.weather}
                          </p>
                        </div>
                        <div className="bg-gradient-to-br from-amber-500/10 to-transparent border border-amber-500/20 rounded-2xl p-6 text-center hover:bg-amber-500/5 transition-colors">
                          <div className="w-12 h-12 bg-amber-500/20 rounded-full flex items-center justify-center text-amber-400 mx-auto mb-4">
                            <Layers className="w-6 h-6" />
                          </div>
                          <h4 className="text-sm text-white/60 uppercase tracking-wider mb-2">
                            Soil
                          </h4>
                          <p className="text-white font-medium">
                            {analysisResult.requirements.soil}
                          </p>
                        </div>
                      </div>
                    </TabsContent>

                    {/* LIFECYCLE TAB */}
                    <TabsContent
                      value="lifecycle"
                      className="m-0 p-6 h-full overflow-y-auto custom-scrollbar focus-visible:outline-none"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6">
                          <h3 className="text-xs text-white/40 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-green-500" /> Key
                            Seasons
                          </h3>
                          <div className="space-y-4">
                            <div className="p-4 rounded-xl bg-white/5 border border-white/5">
                              <p className="text-xs text-green-400 uppercase mb-1">
                                Planting
                              </p>
                              <p className="text-white text-lg">
                                {analysisResult.seasonal.plantingSeason}
                              </p>
                            </div>
                            <div className="p-4 rounded-xl bg-white/5 border border-white/5">
                              <p className="text-xs text-green-400 uppercase mb-1">
                                Peak Growth
                              </p>
                              <p className="text-white text-lg">
                                {analysisResult.seasonal.growthSeason}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6">
                          <h3 className="text-xs text-white/40 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-green-500" />{" "}
                            Advantages
                          </h3>
                          <ul className="space-y-3">
                            {analysisResult.seasonal.advantages.map(
                              (adv, i) => (
                                <li
                                  key={i}
                                  className="flex items-start gap-3 text-white/80 text-sm"
                                >
                                  <div className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 shrink-0" />
                                  {adv}
                                </li>
                              ),
                            )}
                          </ul>
                        </div>
                      </div>
                    </TabsContent>

                    {/* HARVEST TAB */}
                    <TabsContent
                      value="harvest"
                      className="m-0 p-6 h-full overflow-y-auto custom-scrollbar focus-visible:outline-none"
                    >
                      <div className="space-y-6">
                        <div className="flex items-center gap-4 bg-green-500/10 border border-green-500/20 p-4 rounded-xl">
                          <CheckCircle2 className="w-6 h-6 text-green-400" />
                          <div>
                            <p className="text-xs text-green-400 uppercase font-bold">
                              Best Time
                            </p>
                            <p className="text-white">
                              {analysisResult.harvesting.bestTime}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <h3 className="text-xs text-white/40 uppercase tracking-widest">
                            Step-by-Step Method
                          </h3>
                          <div className="grid grid-cols-1 gap-3">
                            {analysisResult.harvesting.steps.map((step, i) => (
                              <div
                                key={i}
                                className="flex items-start gap-4 p-4 rounded-xl bg-white/[0.02] border border-white/10"
                              >
                                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-white/10 text-xs font-bold shrink-0">
                                  {i + 1}
                                </span>
                                <p className="text-white/80 text-sm">{step}</p>
                              </div>
                            ))}
                          </div>
                          <p className="text-xs text-white/30 italic mt-2 border-t border-white/10 pt-2">
                            Method: {analysisResult.harvesting.method}
                          </p>
                        </div>
                      </div>
                    </TabsContent>

                    {/* YIELD TAB (NEW) */}
                    <TabsContent
                      value="yield"
                      className="m-0 p-6 h-full overflow-y-auto custom-scrollbar focus-visible:outline-none"
                    >
                      <div className="flex flex-col h-full w-full">
                        {/* Map Configuration - Full Height */}
                        <div className="relative w-full flex-1 min-h-[400px] rounded-2xl overflow-hidden border border-white/10 shadow-lg bg-zinc-900/50 group">
                          <YieldMap
                            locations={locations}
                            userLocation={userLocation}
                            selectedCrop={analysisResult.name}
                            focusedLocation={
                              locations.length > 0 ? locations[0] : null
                            }
                          />
                          {mapLoading && (
                            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center z-50">
                              <Loader2 className="w-8 h-8 animate-spin text-green-500 mb-2" />
                              <p className="text-white/80 text-xs animate-pulse">
                                Fetching production data...
                              </p>
                            </div>
                          )}

                          <div className="absolute top-4 left-4 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10 pointer-events-none z-[400]">
                            <p className="text-[10px] text-white/70 font-medium flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                              Major Production Hubs
                            </p>
                          </div>
                        </div>
                      </div>
                    </TabsContent>

                    {/* RISKS TAB */}
                    <TabsContent
                      value="risks"
                      className="m-0 p-6 h-full overflow-y-auto custom-scrollbar focus-visible:outline-none"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-red-500/5 border border-red-500/10 rounded-2xl p-6 space-y-4">
                          <h3 className="text-xs text-red-300 uppercase tracking-widest flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4" /> Pests &
                            Threats
                          </h3>
                          <div className="flex flex-wrap gap-2">
                            {analysisResult.risks.pests.map((pest, i) => (
                              <span
                                key={i}
                                className="px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-200 text-sm"
                              >
                                {pest}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="bg-orange-500/5 border border-orange-500/10 rounded-2xl p-6 space-y-4">
                          <h3 className="text-xs text-orange-300 uppercase tracking-widest flex items-center gap-2">
                            <CloudSun className="w-4 h-4" /> Weather Risks
                          </h3>
                          <div className="flex flex-wrap gap-2">
                            {analysisResult.risks.weatherRisks.map(
                              (risk, i) => (
                                <span
                                  key={i}
                                  className="px-3 py-1.5 rounded-lg bg-orange-500/10 border border-orange-500/20 text-orange-200 text-sm"
                                >
                                  {risk}
                                </span>
                              ),
                            )}
                          </div>
                        </div>
                        <div className="md:col-span-2 bg-white/[0.02] border border-white/10 rounded-2xl p-6">
                          <h3 className="text-xs text-white/40 uppercase tracking-widest mb-3">
                            General Challenges
                          </h3>
                          <ul className="space-y-2">
                            {analysisResult.risks.challenges.map((c, i) => (
                              <li
                                key={i}
                                className="text-white/70 text-sm flex gap-2"
                              >
                                <span className="text-white/20">•</span> {c}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </TabsContent>
                  </div>
                </Tabs>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AIAnalyzePage;
