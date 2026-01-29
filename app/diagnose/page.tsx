"use client";

import { useState, useRef, useEffect } from "react";
import {
  Camera,
  Upload,
  X,
  Loader2,
  RefreshCcw,
  ArrowLeft,
  AlertTriangle,
  Info,
  Download,
  Bug,
  ShieldCheck,
  Stethoscope,
  FlaskConical,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import jsPDF from "jspdf";
import { useTranslate } from "@/lib/hooks/use-translate";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";

interface DiagnosisResult {
  problem: {
    layman: string;
    scientific: string;
  };
  cause: string;
  precautions: string[];
  treatments: {
    chemicalCompositions: string[];
    note: string;
  };
  generalAdvice: string;
}

function AIDiagnosePage() {
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [diagnosisResult, setDiagnosisResult] =
    useState<DiagnosisResult | null>(null);
  const [responseLanguage, setResponseLanguage] = useState<
    "en" | "hi" | "bn" | "gu"
  >("en");
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const router = useRouter();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Translation hooks
  const aiCropDiagnose = useTranslate("AI Crop Diagnosis");
  const camera = useTranslate("Camera");
  const upload = useTranslate("Upload");
  const diagnosing = useTranslate("Diagnosing...");
  const identifyIssue = useTranslate("Identify Issue");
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

  const handleSpeak = async () => {
    if (!diagnosisResult) return;

    if (isSpeaking) {
      audioRef.current?.pause();
      setIsSpeaking(false);
      return;
    }

    setIsAudioLoading(true);
    try {
      const textToSpeak = `
        ${diagnosisResult.problem.layman}. 
        ${diagnosisResult.problem.scientific}.
        ${diagnosisResult.cause}.
        ${diagnosisResult.precautions.join(". ")}.
        ${diagnosisResult.generalAdvice}.
      `;

      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: textToSpeak,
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
    toast.success("Camera stopped successfully");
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
      stopCamera();
    }
    toast.success("Photo captured successfully");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCapturedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
    toast.success("Photo uploaded successfully");
  };

  const runDiagnosis = async () => {
    if (!capturedImage) return;
    setIsAnalyzing(true);
    setDiagnosisResult(null);

    try {
      const response = await fetch(capturedImage);
      const blob = await response.blob();

      const formData = new FormData();
      formData.append("image", blob, "diagnose-crop.jpg");
      formData.append("language", responseLanguage);

      const apiResponse = await fetch("/api/diagnose-crop", {
        method: "POST",
        body: formData,
      });

      if (!apiResponse.ok) {
        const errorData = await apiResponse.json();
        throw new Error(errorData.error || "Diagnosis failed");
      }

      const result = await apiResponse.json();
      setDiagnosisResult(result);
    } catch (err: any) {
      console.error("Diagnosis Error:", err);
      toast.error("Diagnosis failed: " + err.message);
    } finally {
      setIsAnalyzing(false);
      toast.success("Diagnosis completed");
    }
  };

  const exportToPDF = async () => {
    if (!diagnosisResult || !capturedImage) return;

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
      const maxWidth = pageWidth - 2 * margin;
      const textLines = pdf.splitTextToSize(text, maxWidth);
      textLines.forEach((line: string) => {
        if (yPosition > pageHeight - margin) {
          pdf.addPage();
          pdf.setFillColor(0, 0, 0);
          pdf.rect(0, 0, pageWidth, pageHeight, "F");
          yPosition = margin;
        }
        pdf.text(line, margin, yPosition);
        yPosition += fontSize * 0.6;
      });
    };

    pdf.setFillColor(0, 0, 0);
    pdf.rect(0, 0, pageWidth, pageHeight, "F");

    pdf.setFillColor(34, 197, 94, 0.1);
    pdf.rect(0, 0, pageWidth, 30, "F");
    addText("Tatva - AI Crop Diagnosis Report", 20, true, [74, 222, 128]);
    yPosition += 10;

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

    addText(
      `Problem: ${diagnosisResult.problem.scientific}`,
      16,
      true,
      [255, 255, 255],
    );
    yPosition += 2;
    addText(
      `Common Name: ${diagnosisResult.problem.layman}`,
      12,
      false,
      [74, 222, 128],
    );
    yPosition += 8;

    pdf.setDrawColor(74, 222, 128);
    pdf.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 5;
    addText("Cause", 14, true, [74, 222, 128]);
    yPosition += 2;
    addText(diagnosisResult.cause, 10, false, [200, 200, 200]);
    yPosition += 8;

    addText("Precautions", 14, true, [74, 222, 128]);
    yPosition += 2;
    diagnosisResult.precautions.forEach((p, i) => {
      addText(`${i + 1}. ${p}`, 10, false, [200, 200, 200]);
      yPosition += 2;
    });
    yPosition += 6;

    addText("Recommended Treatments", 14, true, [74, 222, 128]);
    yPosition += 2;
    addText("Suggested Chemical Compositions:", 11, true, [255, 255, 255]);
    yPosition += 2;
    addText(
      diagnosisResult.treatments.chemicalCompositions.join(", "),
      10,
      false,
      [200, 200, 200],
    );
    yPosition += 4;
    addText("Please Note:", 11, true, [239, 68, 68]);
    yPosition += 2;
    addText(diagnosisResult.treatments.note, 10, false, [239, 68, 68]);

    const fileName = `${diagnosisResult.problem.scientific.replace(/\s+/g, "_")}_Diagnosis_Report.pdf`;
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

      <div className="fixed inset-0 overflow-hidden pointer-events-none z-1">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-green-500/3 rounded-full blur-3xl animate-pulse" />
        <div
          className="absolute bottom-0 right-1/4 w-96 h-96 bg-emerald-500/3 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: "1s" }}
        />
      </div>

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
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => (window.location.href = "/dashboard")}
            className="group relative flex items-center gap-3 px-6 py-2.5 rounded-full bg-white/[0.03] backdrop-blur-md border border-white/10 hover:border-green-500/40 hover:bg-green-500/5 transition-all duration-500 shadow-2xl hover:shadow-green-500/10"
          >
            <ArrowLeft className="relative w-4 h-4 text-green-400 group-hover:-translate-x-1 transition-transform" />
            <span className="relative text-sm font-bold uppercase tracking-[0.2em] text-white">
              Back to <span className="text-green-400">Dashboard</span>
            </span>
          </button>
        </div>

        <div className="text-center mb-4">
          <h1 className="text-4xl md:text-5xl font-extralight mb-2 tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-white via-white to-white leading-tight">
            {aiCropDiagnose}
          </h1>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {!diagnosisResult ? (
            <div className="flex flex-col items-center justify-center">
              <div className="w-full max-w-4xl backdrop-blur-2xl bg-white/[0.02] border border-white/10 rounded-3xl p-4 md:p-6 shadow-2xl">
                {isCameraOpen ? (
                  <div className="space-y-4">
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
                          className="p-3 rounded-full bg-black/50 backdrop-blur-xl border border-white/20 hover:bg-red-500/80 transition-all group"
                        >
                          <X className="w-5 h-5 text-white" />
                        </button>
                        <button
                          onClick={capturePhoto}
                          className="relative p-1 rounded-full border-4 border-white/30 hover:border-white transition-all"
                        >
                          <div className="w-14 h-14 rounded-full bg-white active:scale-90 transition-transform shadow-lg" />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : capturedImage ? (
                  <div className="space-y-6 max-w-4xl mx-auto">
                    <div className="relative aspect-video rounded-2xl overflow-hidden border border-white/20 shadow-2xl">
                      <img
                        src={capturedImage}
                        className="w-full h-full object-cover"
                        alt="Captured Sample"
                      />
                      <button
                        onClick={() => setCapturedImage(null)}
                        className="absolute top-4 right-4 p-2.5 rounded-xl bg-black/60 backdrop-blur-xl border border-white/20 hover:bg-red-500/80 transition-all"
                      >
                        <X className="w-4 h-4 text-white" />
                      </button>
                    </div>

                    <div className="bg-white/[0.03] border border-white/10 rounded-xl p-4">
                      <label className="block text-sm text-white/60 mb-3">
                        {responseLanguageLabel}
                      </label>
                      <select
                        value={responseLanguage}
                        onChange={(e) =>
                          setResponseLanguage(e.target.value as any)
                        }
                        className="w-full bg-black/50 border border-white/20 text-white rounded-lg px-4 py-3 focus:outline-none focus:border-green-500 transition-all"
                      >
                        <option value="en">English</option>
                        <option value="hi">हिन्दी (Hindi)</option>
                        <option value="bn">বাংলা (Bengali)</option>
                        <option value="gu">ગુજરાતી (Gujarati)</option>
                      </select>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <button
                        onClick={runDiagnosis}
                        disabled={isAnalyzing}
                        className="flex-1 bg-teal-800 hover:bg-teal-700 disabled:opacity-50 text-white py-3.5 rounded-xl flex items-center justify-center gap-3 transition-all"
                      >
                        {isAnalyzing ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />{" "}
                            {diagnosing}
                          </>
                        ) : (
                          identifyIssue
                        )}
                      </button>
                      <button
                        onClick={() => setCapturedImage(null)}
                        disabled={isAnalyzing}
                        className="px-8 py-3.5 border border-white/20 rounded-xl hover:bg-white/5 transition-all"
                      >
                        {discard}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto">
                    <button
                      onClick={startCamera}
                      className="group relative h-64 bg-gradient-to-br from-white/[0.03] to-transparent border border-white/10 rounded-2xl flex flex-col items-center justify-center gap-4 hover:border-green-500/40 transition-all duration-500"
                    >
                      <div className="relative w-14 h-14 rounded-2xl bg-green-500/10 flex items-center justify-center text-green-400 group-hover:scale-110 transition-transform">
                        <Camera className="w-7 h-7" />
                      </div>
                      <div className="relative text-center">
                        <p className="text-xl font-light tracking-wide mb-1">
                          {camera}
                        </p>
                        <p className="text-white text-sm tracking-wider uppercase">
                          Live Diagnosis
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="group relative h-64 bg-gradient-to-br from-white/[0.03] to-transparent border border-white/10 rounded-2xl flex flex-col items-center justify-center gap-4 hover:border-emerald-500/40 transition-all duration-500"
                    >
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileUpload}
                        accept="image/*"
                        className="hidden"
                      />
                      <div className="relative w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
                        <Upload className="w-7 h-7" />
                      </div>
                      <div className="relative text-center">
                        <p className="text-xl font-light tracking-wide mb-1">
                          {upload}
                        </p>
                        <p className="text-white text-sm tracking-wider uppercase">
                          Upload Image
                        </p>
                      </div>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col">
              <div className="backdrop-blur-2xl bg-white/[0.02] border border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
                <div className="bg-gradient-to-r from-red-500/10 to-transparent border-b border-white/10 px-4 py-3 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-4">
                    <div className="text-sm font-medium uppercase tracking-[0.2em] text-red-400">
                      Diagnosis Result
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
                      className="p-2.5 rounded-xl bg-green-500/10 hover:bg-green-500/20 border border-green-500/20 transition-all shadow-lg shadow-green-500/5"
                    >
                      <Download className="w-5 h-5 text-green-400" />
                    </button>
                    <button
                      onClick={() => setDiagnosisResult(null)}
                      className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all"
                    >
                      <RefreshCcw className="w-5 h-5 text-white" />
                    </button>
                  </div>
                </div>

                <Tabs defaultValue="identification" className="flex flex-col">
                  <div className="px-4 py-1.5 border-b border-white/5 bg-white/[0.01]">
                    <TabsList className="bg-transparent gap-2 h-10 p-0 justify-start">
                      <TabsTrigger
                        value="identification"
                        className="data-[state=active]:bg-red-500/10 data-[state=active]:text-red-400 px-4 py-1.5 rounded-xl transition-all text-sm"
                      >
                        Identification
                      </TabsTrigger>
                      <TabsTrigger
                        value="cause"
                        className="data-[state=active]:bg-orange-500/10 data-[state=active]:text-orange-400 px-4 py-1.5 rounded-xl transition-all text-sm"
                      >
                        Cause
                      </TabsTrigger>
                      <TabsTrigger
                        value="precautions"
                        className="data-[state=active]:bg-blue-500/10 data-[state=active]:text-blue-400 px-4 py-1.5 rounded-xl transition-all text-sm"
                      >
                        Precautions
                      </TabsTrigger>
                      <TabsTrigger
                        value="treatment"
                        className="data-[state=active]:bg-green-500/10 data-[state=active]:text-green-400 px-4 py-1.5 rounded-xl transition-all text-sm"
                      >
                        Treatment
                      </TabsTrigger>
                    </TabsList>
                  </div>

                  <div>
                    <TabsContent
                      value="identification"
                      className="m-0 p-3 custom-scrollbar max-h-[calc(100vh-320px)] overflow-y-auto"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                        <div className="md:col-span-12">
                          <div className="grid grid-cols-2 gap-3 mb-2">
                            <div className="bg-white/[0.03] p-3 rounded-xl border border-white/10">
                              <p className="text-sm text-white/40 uppercase tracking-wider mb-1">
                                Scientific Name
                              </p>
                              <p className="text-lg font-light text-red-400 italic leading-tight">
                                {diagnosisResult.problem.scientific}
                              </p>
                            </div>
                            <div className="bg-white/[0.03] p-3 rounded-xl border border-white/10">
                              <p className="text-sm text-white/40 uppercase tracking-wider mb-1">
                                Common Name
                              </p>
                              <p className="text-lg font-light text-white leading-tight">
                                {diagnosisResult.problem.layman}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="md:col-span-4">
                          <div className="relative aspect-video rounded-2xl overflow-hidden border border-white/20 shadow-xl group">
                            <img
                              src={capturedImage!}
                              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                              alt="Sample"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                            <div className="absolute bottom-3 left-3 flex items-center gap-2">
                              <div className="w-1.5 h-1.5 bg-red-400 rounded-full animate-pulse shadow-lg shadow-red-500/50" />
                              <span className="text-sm text-white tracking-wider uppercase">
                                Sample
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="md:col-span-8">
                          <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-4 h-full">
                            <p className="text-sm text-white/40 uppercase tracking-wider mb-1">
                              Diagnosis Details
                            </p>
                            <p className="text-lg text-white font-light leading-relaxed">
                              {diagnosisResult.generalAdvice}
                            </p>
                          </div>
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent
                      value="cause"
                      className="m-0 p-3 custom-scrollbar max-h-[calc(100vh-320px)] overflow-y-auto"
                    >
                      <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6">
                        <h3 className="text-sm tracking-widest text-white uppercase mb-4 flex items-center gap-2">
                          <Bug className="w-4 h-4 text-orange-400" />
                          How it Occurred
                        </h3>
                        <p className="text-lg text-white font-light leading-relaxed">
                          {diagnosisResult.cause}
                        </p>
                      </div>
                    </TabsContent>

                    <TabsContent
                      value="precautions"
                      className="m-0 p-3 custom-scrollbar max-h-[calc(100vh-320px)] overflow-y-auto"
                    >
                      <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6">
                        <h3 className="text-sm tracking-widest text-white uppercase mb-6 flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-blue-400" />
                          Recommended Precautions
                        </h3>
                        <div className="space-y-4">
                          {diagnosisResult.precautions.map((p, i) => (
                            <div
                              key={i}
                              className="flex gap-4 p-4 bg-white/5 rounded-xl border border-white/10"
                            >
                              <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
                                {i + 1}
                              </div>
                              <p className="text-white">{p}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent
                      value="treatment"
                      className="m-0 p-3 custom-scrollbar max-h-[calc(100vh-320px)] overflow-y-auto"
                    >
                      <div className="space-y-4">
                        <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6">
                          <h3 className="text-sm tracking-widest text-white uppercase mb-6 flex items-center gap-2">
                            <FlaskConical className="w-4 h-4 text-teal-400" />
                            Chemical Compositions
                          </h3>
                          <div className="flex flex-wrap gap-2 mb-6">
                            {diagnosisResult.treatments.chemicalCompositions.map(
                              (c, i) => (
                                <span
                                  key={i}
                                  className="px-4 py-2 bg-teal-500/20 border border-teal-500/20 rounded-lg text-teal-200"
                                >
                                  {c}
                                </span>
                              ),
                            )}
                          </div>
                        </div>
                        <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6">
                          <h3 className="text-sm tracking-widest text-white uppercase mb-4 flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4" />
                            Critical Note
                          </h3>
                          <p className="text-lg text-white">
                            {diagnosisResult.treatments.note}
                          </p>
                          <p className="mt-4 text-sm text-red-200/60">
                            Important: Never apply chemicals without consulting
                            an expert first.
                          </p>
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

export default AIDiagnosePage;
