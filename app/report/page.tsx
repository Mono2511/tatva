"use client";

import { motion } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import {
  AlertCircle,
  FileWarning,
  Loader2,
  Bug, // Pest
  Sprout, // Disease
  CloudLightning, // Calamity
  AlertTriangle, // Artificial
  Wrench, // Equipment
  MapPin,
  Building2,
  Hash,
  Droplets, // Irrigation
  Flame, // Fire
  PawPrint, // Wildlife
  Skull, // Soil/Nutrient
  Camera,
  X,
  Trash2,
} from "lucide-react";
import { toast } from "react-toastify";

// Define Incident Types with Lucide Icons
const INCIDENT_TYPES = [
  { id: "pest", label: "Pest / Insect Attack", icon: Bug },
  { id: "disease", label: "Crop Disease / Fungal", icon: Sprout },
  {
    id: "calamity",
    label: "Natural Calamity (Flood/Drought)",
    icon: CloudLightning,
  },
  {
    id: "artificial",
    label: "Artificial / Man-made Damage",
    icon: AlertTriangle,
  },
  {
    id: "equipment",
    label: "Infrastructure / Equipment Failure",
    icon: Wrench,
  },
  {
    id: "irrigation",
    label: "Irrigation / Water Supply Issue",
    icon: Droplets,
  },
  { id: "wildlife", label: "Wildlife Encroachment / Damage", icon: PawPrint },
  { id: "fire", label: "Fire / Electrical Accident", icon: Flame },
  { id: "soil", label: "Soil Health / Nutrient Deficiency", icon: AlertCircle },
];

const SHOT_GUIDES = [
  {
    title: "Wide Angle",
    description:
      "Capture the entire affected area to show the scale of the issue.",
    shortLabel: "Wide",
  },
  {
    title: "Close Up",
    description:
      "Get close to a specific plant/part to show detailed symptoms (leaves, roots, pests).",
    shortLabel: "Close-up",
  },
  {
    title: "Mid Range",
    description: "Capture a patch of plants to show the spread pattern.",
    shortLabel: "Mid",
  },
  {
    title: "Underside / Root",
    description:
      "Flip a leaf or show the root zone if relevant to the problem.",
    shortLabel: "Detail",
  },
  {
    title: "Perspective",
    description:
      "Stand back to show the height difference or overall crop health context.",
    shortLabel: "Context",
  },
];

export default function ReportIncidentPage() {
  const [user, setUser] = useState<User | null>(null);
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  // Form State
  const [selectedPropertyId, setSelectedPropertyId] = useState("");
  const [selectedIncidentType, setSelectedIncidentType] = useState("");
  const [description, setDescription] = useState("");

  // Camera State
  const [previewImages, setPreviewImages] = useState<string[]>([]);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Derived State
  const selectedProperty = properties.find((p) => p.id === selectedPropertyId);

  useEffect(() => {
    return () => {
      // Cleanup stream on unmount
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setIsCameraOpen(true);

      // Allow state update to render video element then attach stream
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 100);
    } catch (err) {
      console.error("Error accessing camera:", err);
      toast.error("Unable to access camera. Please check permissions.");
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
      setPreviewImages((prev) => [...prev, imageUrl]);

      if (previewImages.length + 1 >= 5) {
        stopCamera();
      }
    }
  };

  const removePhoto = (index: number) => {
    setPreviewImages((prev) => prev.filter((_, i) => i !== index));
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        router.push("/auth");
        return;
      }
      setUser(currentUser);

      // Fetch Properties
      try {
        const q = query(
          collection(db, "properties"),
          where("userId", "==", currentUser.uid),
        );
        const snapshot = await getDocs(q);
        const props = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setProperties(props);
      } catch (error) {
        console.error("Error fetching properties:", error);
        toast.error("Failed to load your properties.");
      } finally {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPropertyId || !selectedIncidentType || !description) {
      toast.error("Please fill in all required fields.");
      return;
    }

    if (previewImages.length < 2) {
      toast.error("Please capture at least 2 photos of evidence.");
      return;
    }

    setSubmitting(true);
    try {
      // Upload Images
      const uploadedImageUrls: string[] = [];

      // Upload sequentially or parallel
      for (const base64Image of previewImages) {
        // Convert Base64 to Blob
        const res = await fetch(base64Image);
        const blob = await res.blob();
        const file = new File([blob], "evidence.jpg", { type: "image/jpeg" });

        const formData = new FormData();
        formData.append("file", file);
        formData.append("folder", "incidents");

        const uploadReq = await fetch("/api/upload-image", {
          method: "POST",
          body: formData,
        });

        if (uploadReq.ok) {
          const data = await uploadReq.json();
          if (data.secure_url) {
            uploadedImageUrls.push(data.secure_url);
          }
        } else {
          console.error("Image upload failed");
        }
      }

      // Generate 8-digit Incident ID
      const incidentId = Math.floor(
        10000000 + Math.random() * 90000000,
      ).toString();

      const incidentTypeLabel = INCIDENT_TYPES.find(
        (t) => t.id === selectedIncidentType,
      )?.label;

      await addDoc(collection(db, "incidents"), {
        userId: user?.uid,
        propertyId: selectedPropertyId,
        incidentId: incidentId,
        type: selectedIncidentType,
        title: incidentTypeLabel,
        description: description,
        status: "open",
        images: uploadedImageUrls,
        createdAt: serverTimestamp(),
        propertySnapshot: {
          name: selectedProperty.name,
          address: selectedProperty.propertyAddress,
          pincode: selectedProperty.pincode,
        },
      });

      // Prepare Email Content (Reuse existing logic)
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
                    .badge { display: inline-block; background-color: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.2); color: #ef4444; padding: 6px 12px; border-radius: 9999px; font-size: 12px; font-weight: bold; text-transform: uppercase; margin-bottom: 20px; }
                    .section-title { font-size: 12px; font-weight: bold; color: #71717a; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 10px; margin-top: 30px; border-bottom: 1px solid #27272a; padding-bottom: 5px; }
                    .info-grid { display: table; width: 100%; border-collapse: collapse; }
                    .info-row { display: table-row; }
                    .info-label { display: table-cell; padding: 8px 0; color: #a1a1aa; font-size: 14px; width: 40%; }
                    .info-value { display: table-cell; padding: 8px 0; color: #ffffff; font-size: 14px; font-weight: 500; }
                    .content { padding: 30px; }
                    .footer { text-align: center; color: #52525b; font-size: 12px; padding: 20px; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header"><h1>TATVA<span>AGRO</span></h1></div>
                    <div class="content">
                         <div style="text-align: center;">
                            <span class="badge">Report Successful</span>
                            <h2 style="font-size: 24px;">Report #${incidentId}</h2>
                        </div>
                        <div class="section-title">Details</div>
                        <div class="info-grid">
                            <div class="info-row"><span class="info-label">Type</span><span class="info-value">${incidentTypeLabel}</span></div>
                            <div class="info-row"><span class="info-label">Property</span><span class="info-value">${selectedProperty.name}</span></div>
                        </div>
                        <div class="section-title">Evidence</div>
                        <p style="color: #a1a1aa; font-size: 14px;">${uploadedImageUrls.length} photos uploaded.</p>
                    </div>
                     <div class="footer"><p>&copy; Tatva Agro</p></div>
                </div>
            </body>
            </html>
            `;

      // Send Email
      if (user?.email) {
        await fetch("/api/send-mail", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            recipients: [
              { email: user.email, name: user.displayName || "User" },
            ],
            subject: `[Incident Report #${incidentId}] ${incidentTypeLabel}`,
            htmlContent: emailHtml,
          }),
        });
      }

      toast.success(`Incident Report #${incidentId} Submitted!`);
      router.push(`/property/${selectedPropertyId}`);
    } catch (error) {
      console.error("Error submitting report:", error);
      toast.error("Failed to submit incident report.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return null;

  return (
    <div className="min-h-screen bg-black text-white selection:bg-green-500/30 pb-24">
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px] z-10" />
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover opacity-70"
        >
          <source src="/bgvideo.mp4" type="video/mp4" />
        </video>
      </div>

      <div className="relative z-10 container max-w-5xl mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 text-center"
        >
          <h1 className="text-4xl font-bold mb-4">
            Report an <span className="text-green-500">Issue</span>
          </h1>
          <p className="text-white/60 text-lg max-w-2xl mx-auto">
            Please provide accurate details to help our agronomy team assess the
            situation.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <form
            onSubmit={handleSubmit}
            className="bg-zinc-900/80 backdrop-blur-md border border-white/10 rounded-3xl p-8 md:p-10 space-y-10 shadow-2xl"
          >
            {/* Section 1: Property Details */}
            <div>
              <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2 border-b border-white/10 pb-4">
                <Building2 className="w-5 h-5 text-green-500" />
                Property Information
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Property Selector */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider">
                    Select Property
                  </label>
                  <div className="relative">
                    <select
                      value={selectedPropertyId}
                      onChange={(e) => setSelectedPropertyId(e.target.value)}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-4 text-white appearance-none focus:outline-none focus:border-green-500 transition-colors cursor-pointer"
                    >
                      <option value="" disabled>
                        -- Select a Property --
                      </option>
                      {properties.map((prop) => (
                        <option
                          key={prop.id}
                          value={prop.id}
                          className="bg-zinc-900"
                        >
                          {prop.name} (ID: {prop.id})
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                      <svg
                        className="w-4 h-4 text-white/40"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </div>
                  </div>
                  <p className="text-xs text-white/30 pl-1">
                    Choose the affected property from your list.
                  </p>
                </div>

                {/* Auto-filled Property ID */}
                <div className="space-y-2">
                  <label className="flex items-center gap-1 text-xs font-bold text-white/40 uppercase tracking-wider">
                    <Hash className="w-3 h-3" /> Property ID
                  </label>
                  <input
                    type="text"
                    value={selectedPropertyId || "Not Selected"}
                    disabled
                    className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-4 text-white/50 cursor-not-allowed font-mono"
                  />
                </div>

                {/* Auto-filled Name */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider">
                    Property Name
                  </label>
                  <input
                    type="text"
                    value={selectedProperty?.name || ""}
                    placeholder="Auto-filled..."
                    disabled
                    className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-4 text-white/70 cursor-not-allowed"
                  />
                </div>

                {/* Auto-filled Address */}
                <div className="space-y-2">
                  <label className="flex items-center gap-1 text-xs font-bold text-white/40 uppercase tracking-wider">
                    <MapPin className="w-3 h-3" /> Location
                  </label>
                  <input
                    type="text"
                    value={
                      selectedProperty
                        ? `${selectedProperty.propertyAddress}, ${selectedProperty.city}`
                        : ""
                    }
                    placeholder="Auto-filled..."
                    disabled
                    className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-4 text-white/70 cursor-not-allowed"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Incident Details */}
            <div>
              <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2 border-b border-white/10 pb-4">
                <FileWarning className="w-5 h-5 text-red-500" />
                Incident Details
              </h2>

              <div className="space-y-8">
                {/* Incident Type Grid */}
                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-4">
                    Type of Incident
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    {INCIDENT_TYPES.map((type) => {
                      const Icon = type.icon;
                      const isSelected = selectedIncidentType === type.id;
                      return (
                        <div
                          key={type.id}
                          onClick={() => setSelectedIncidentType(type.id)}
                          className={`cursor-pointer p-4 rounded-xl border flex flex-col items-center justify-center gap-3 text-center transition-all h-32 ${
                            isSelected
                              ? "bg-white text-black border-white shadow-lg scale-105"
                              : "bg-black/40 border-white/10 text-white/60 hover:text-white hover:border-white/30 hover:bg-white/5"
                          }`}
                        >
                          <Icon
                            className={`w-8 h-8 ${isSelected ? "text-red-600" : "text-current"}`}
                          />
                          <span className="text-xs leading-tight">
                            {type.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Description (Title Removed) */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-wider">
                    Detailed Description
                  </label>
                  <textarea
                    rows={6}
                    placeholder="Please describe the damage, observed symptoms, or specific event in detail. Include any relevant timeline information."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-4 text-white focus:outline-none focus:border-green-500 transition-colors placeholder:text-white/20 resize-none"
                  ></textarea>
                </div>
              </div>
            </div>

            {/* Section 3: Evidence Capture */}
            <div>
              <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2 border-b border-white/10 pb-4">
                <Camera className="w-5 h-5 text-blue-500" />
                Visual Evidence
              </h2>

              <div className="space-y-6">
                <div className="bg-black/40 border border-white/10 rounded-2xl p-6 overflow-hidden">
                  {isCameraOpen ? (
                    <div className="relative aspect-video bg-black rounded-xl overflow-hidden mb-6 border border-white/10 shadow-2xl">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                      />
                      <canvas ref={canvasRef} className="hidden" />

                      {/* Shot Guide Overlay */}
                      <div className="absolute top-4 left-4 right-4 bg-black/60 backdrop-blur-md rounded-xl p-4 border border-white/10 pointer-events-none z-20">
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center border border-green-500/30 shrink-0">
                            <Camera className="w-5 h-5 text-green-400" />
                          </div>
                          <div>
                            <h3 className="text-white font-bold text-sm uppercase tracking-wider flex items-center gap-2">
                              {SHOT_GUIDES[previewImages.length]?.title ||
                                "Additional Evidence"}
                              <span className="text-white/40 text-[10px] bg-white/10 px-2 py-0.5 rounded-full">
                                Shot {previewImages.length + 1} of 5
                              </span>
                            </h3>
                            <p className="text-white/70 text-xs mt-1 leading-relaxed">
                              {SHOT_GUIDES[previewImages.length]?.description ||
                                "Capture any other relevant details to support your report."}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Camera Controls */}
                      <div className="absolute bottom-6 left-0 right-0 flex items-center justify-center gap-6 z-20">
                        <button
                          type="button"
                          onClick={stopCamera}
                          className="p-4 rounded-full bg-white/10 backdrop-blur-md text-white border border-white/20 hover:bg-white/20 transition-all shadow-lg"
                        >
                          <X className="w-6 h-6" />
                        </button>
                        <button
                          type="button"
                          onClick={capturePhoto}
                          disabled={previewImages.length >= 5}
                          className="p-1 rounded-full border-4 border-white/30 hover:border-white transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-xl group"
                        >
                          <div className="w-16 h-16 rounded-full bg-white transition-transform active:scale-90 shadow-inner group-hover:scale-95" />
                        </button>
                      </div>

                      {/* Flash/Overlay Effect */}
                      <div className="absolute inset-0 pointer-events-none border-[1px] border-white/10 rounded-xl z-10" />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-10 text-center">
                      <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-4 text-white/20">
                        <Camera className="w-10 h-10" />
                      </div>
                      <p className="text-white font-medium mb-1">
                        Start Evidence Capture
                      </p>
                      <p className="text-white/40 text-sm mb-6 max-w-xs">
                        Follow the on-screen guides to capture 5 key angles of
                        the affected area.
                      </p>
                      <button
                        type="button"
                        onClick={startCamera}
                        disabled={previewImages.length >= 5}
                        className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-blue-900/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                      >
                        <Camera className="w-5 h-5" />
                        {previewImages.length === 0
                          ? "Start Camera"
                          : "Continue Capture"}
                      </button>
                    </div>
                  )}

                  {/* Gallery */}
                  {previewImages.length > 0 && (
                    <div className="space-y-4 mt-6 pt-6 border-t border-white/5">
                      <h4 className="text-xs font-bold text-white/40 uppercase tracking-wider">
                        Captured Shots
                      </h4>
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        {previewImages.map((img, idx) => (
                          <div key={idx} className="relative group">
                            {/* Label Badge */}
                            <div className="absolute -top-2 left-2 z-10 bg-green-500 text-black text-[9px] font-bold px-2 py-0.5 rounded-full uppercase shadow-lg">
                              {SHOT_GUIDES[idx]?.shortLabel ||
                                `Shot ${idx + 1}`}
                            </div>
                            <div className="relative aspect-square rounded-xl overflow-hidden border border-white/10">
                              <img
                                src={img}
                                alt={`Evidence ${idx + 1}`}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <button
                                  type="button"
                                  onClick={() => removePhoto(idx)}
                                  className="p-2 bg-red-500/80 hover:bg-red-500 text-white rounded-lg transition-colors shadow-lg"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                        {/* Placeholder slots for remaining */}
                        {Array.from({
                          length: Math.max(0, 5 - previewImages.length),
                        }).map((_, i) => {
                          const nextIdx = previewImages.length + i;
                          return (
                            <div
                              key={`empty-${i}`}
                              className="aspect-square rounded-xl border border-dashed border-white/10 bg-white/5 flex flex-col items-center justify-center gap-2 text-center p-2"
                            >
                              <span className="text-white/20 text-xs font-bold uppercase">
                                {SHOT_GUIDES[nextIdx]?.shortLabel || "Extra"}
                              </span>
                              <Camera className="w-4 h-4 text-white/10" />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex justify-between items-center mt-4 px-1">
                    <span
                      className={`text-xs font-bold uppercase tracking-wider ${previewImages.length < 2 ? "text-red-400" : "text-green-400"}`}
                    >
                      {previewImages.length} / 5 Photos
                    </span>
                    {previewImages.length < 2 && (
                      <span className="text-xs text-red-500/60 font-medium bg-red-500/10 px-2 py-1 rounded-md border border-red-500/10">
                        * Minimum 2 Required
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Submit Action */}
            <div className="pt-6 border-t border-white/10 flex items-center justify-between">
              <p className="text-xs text-white/30 italic hidden md:block">
                *All reports are reviewed by our agronomy experts within 24
                hours.
              </p>
              <button
                type="submit"
                disabled={
                  submitting ||
                  !selectedPropertyId ||
                  !selectedIncidentType ||
                  !description
                }
                className="w-full md:w-auto bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-lg font-bold px-10 py-4 rounded-xl shadow-lg shadow-red-900/20 transition-all flex items-center justify-center gap-3 transform hover:-translate-y-1"
              >
                {submitting ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <FileWarning className="w-6 h-6" />
                )}
                SUBMIT OFFICIAL REPORT
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
