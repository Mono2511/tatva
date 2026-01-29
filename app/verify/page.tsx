"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc, updateDoc, setDoc } from "firebase/firestore";
import { toast } from "react-toastify";
import { Loader2, ShieldCheck, ArrowLeft, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function VerifyPage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [otp, setOtp] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        router.push("/auth");
      } else {
        setUser(currentUser);
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, [router]);

  const handleSendOTP = async () => {
    if (!user) return;
    setIsSending(true);
    try {
      const generatedOtp = Math.floor(
        100000 + Math.random() * 900000,
      ).toString();

      await setDoc(
        doc(db, "farmers", user.uid),
        {
          verificationCode: generatedOtp,
          verificationSentAt: new Date().toISOString(),
        },
        { merge: true },
      );

      const response = await fetch("/api/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email, otp: generatedOtp }),
      });

      if (!response.ok) throw new Error("Failed to send email");

      toast.success("Verification code sent to " + user.email);
    } catch (error) {
      console.error(error);
      toast.error("Could not send verification code.");
    } finally {
      setIsSending(false);
    }
  };

  const handleVerify = async () => {
    if (!user) return;
    setIsVerifying(true);
    try {
      const userDoc = await getDoc(doc(db, "farmers", user.uid));
      if (!userDoc.exists()) return;

      const data = userDoc.data();
      if (data.verificationCode === otp) {
        const now = new Date().toISOString();
        await setDoc(
          doc(db, "farmers", user.uid),
          {
            emailVerified: true,
            verifiedAt: now,
            verificationCode: null,
          },
          { merge: true },
        );
        toast.success("Profile verified successfully!");
        router.push("/profile");
      } else {
        toast.error("Invalid verification code.");
      }
    } catch (error) {
      console.error(error);
      toast.error("Verification failed.");
    } finally {
      setIsVerifying(false);
    }
  };

  if (loading)
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-green-500 animate-spin" />
      </div>
    );

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background Video */}
      <div className="absolute inset-0 z-0">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover opacity-30"
        >
          <source src="/bgvideo.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/80" />
      </div>

      <div className="relative z-10 w-full max-w-md bg-zinc-900/80 backdrop-blur-xl border border-white/10 p-8 rounded-3xl shadow-2xl">
        <button
          onClick={() => router.push("/profile")}
          className="absolute top-6 left-6 text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center space-y-6 pt-6">
          <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center border border-green-500/20">
            <ShieldCheck className="w-8 h-8 text-green-500" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-white">
              Verify Your Profile
            </h1>
            <p className="text-zinc-400 text-sm">
              Add an extra layer of security to your account.
            </p>
          </div>

          <div className="w-full p-4 bg-white/5 rounded-xl flex items-center gap-3 border border-white/5">
            <Mail className="w-5 h-5 text-zinc-500" />
            <span className="text-zinc-300 text-sm">{user?.email}</span>
          </div>

          <div className="w-full space-y-4">
            <div className="space-y-2">
              <Button
                onClick={handleSendOTP}
                disabled={isSending}
                variant="outline"
                className="w-full border-green-500/30 hover:bg-green-500/10 text-green-400 h-12"
              >
                {isSending ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : null}
                {isSending ? "Sending..." : "Send Verification Code"}
              </Button>
            </div>

            <div className="space-y-2">
              <Input
                type="text"
                placeholder="Enter 6-digit Code"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="text-center text-lg tracking-widest bg-black/50 border-white/10 h-12 text-white"
              />
              <Button
                onClick={handleVerify}
                disabled={isVerifying || otp.length !== 6}
                className="w-full bg-green-600 hover:bg-green-500 text-white h-12"
              >
                {isVerifying ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : null}
                Verify & Continue
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
