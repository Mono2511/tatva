"use client";

import React, { useRef, useState, useCallback } from "react";
import { Camera, RefreshCw, CheckCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CameraCaptureProps {
  onCapture: (imageBlob: Blob) => void;
  onClose: () => void;
}

export function CameraCapture({ onCapture, onClose }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setIsCameraActive(true);
    } catch (err) {
      console.error("Error accessing camera:", err);
      alert("Could not access camera. Please check permissions.");
    }
  };

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    setIsCameraActive(false);
  }, [stream]);

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext("2d");

      if (context) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);

        const dataUrl = canvas.toDataURL("image/jpeg");
        setCapturedImage(dataUrl);
        stopCamera();
      }
    }
  };

  const handleRetake = () => {
    setCapturedImage(null);
    startCamera();
  };

  const handleConfirm = () => {
    if (capturedImage) {
      // Convert dataUrl to blob
      fetch(capturedImage)
        .then((res) => res.blob())
        .then((blob) => {
          onCapture(blob);
          onClose();
        });
    }
  };

  React.useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-xl transition-all duration-700">
      <div className="relative w-full max-w-2xl bg-zinc-900/50 border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
        <div className="p-6 border-b border-white/10 flex justify-between items-center">
          <h3 className="text-xl font-extralight tracking-widest text-white uppercase">
            Real-time Photo Verification
          </h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/5 rounded-full transition-colors"
          >
            <X className="w-6 h-6 text-white/40" />
          </button>
        </div>

        <div className="relative aspect-video bg-black flex items-center justify-center">
          {!capturedImage ? (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <img
              src={capturedImage}
              alt="Captured"
              className="w-full h-full object-cover"
            />
          )}

          {isCameraActive && !capturedImage && (
            <div className="absolute inset-0 border-[2px] border-white/20 pointer-events-none flex items-center justify-center">
              <div className="w-64 h-80 border-[2px] border-green-500/50 rounded-[100px] bg-green-500/5" />
            </div>
          )}
        </div>

        <div className="p-8 flex justify-center gap-6">
          {!capturedImage ? (
            <Button
              onClick={capturePhoto}
              className="h-16 w-16 rounded-full bg-white text-black hover:bg-white/90 shadow-xl shadow-white/10 transition-transform active:scale-95"
            >
              <Camera className="w-8 h-8" />
            </Button>
          ) : (
            <>
              <Button
                onClick={handleRetake}
                variant="outline"
                className="h-14 px-8 rounded-2xl border-white/10 text-white hover:bg-white/5 font-light tracking-widest uppercase"
              >
                <RefreshCw className="w-5 h-5 mr-3" />
                Retake
              </Button>
              <Button
                onClick={handleConfirm}
                className="h-14 px-8 rounded-2xl bg-green-600 text-white hover:bg-green-500 font-light tracking-widest uppercase"
              >
                <CheckCircle className="w-5 h-5 mr-3" />
                Confirm
              </Button>
            </>
          )}
        </div>

        <canvas ref={canvasRef} className="hidden" />
      </div>
    </div>
  );
}
