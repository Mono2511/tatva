"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Leaf,
  Loader2,
  MapPin,
  Building,
  ArrowLeft,
  X,
  Check,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { useEffect, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { toast } from "react-toastify";
import Link from "next/link";
import { indianStatesAndCities } from "@/lib/indian-cities-states";
import dynamic from "next/dynamic";

const LocationPicker = dynamic(() => import("@/components/LocationPicker"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[400px] bg-white/5 rounded-2xl flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-green-500" />
    </div>
  ),
});

import { validatePincode } from "@/lib/pincode-validator";

const INDIAN_CROPS = [
  "Rice (Paddy)",
  "Wheat",
  "Sugarcane",
  "Cotton",
  "Maize",
  "Turmeric",
  "Groundnut",
  "Soybean",
  "Onion",
  "Potato",
  "Tomato",
  "Chilli",
  "Pulses (Dal)",
  "Mustard",
  "Coconut",
  "Fruits",
  "Vegetables",
  "Flower",
];

const INDIAN_SOIL_TYPES = [
  "Alluvial Soil (Jalod)",
  "Black Soil (Regur)",
  "Red Soil (Lal)",
  "Laterite Soil",
  "Desert / Arid Soil",
  "Forest / Mountain Soil",
  "Saline / Alkaline Soil",
  "Peaty / Marshy Soil",
];

export default function CreatePropertyPage() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [propertyName, setPropertyName] = useState("");
  const [propertyType, setPropertyType] = useState("Irrigated Land (Bagayat)");
  const [soilType, setSoilType] = useState("");
  const [propertyNumber, setPropertyNumber] = useState("");
  const [ownerAddress, setOwnerAddress] = useState("");
  const [propertyAddress, setPropertyAddress] = useState("");
  const [pincode, setPincode] = useState("");
  const [selectedState, setSelectedState] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [cities, setCities] = useState<string[]>([]);
  const [pincodeError, setPincodeError] = useState("");
  const [totalArea, setTotalArea] = useState("");
  const [divisions, setDivisions] = useState("");
  const [step, setStep] = useState(1);
  const [location, setLocation] = useState<{
    lat: number;
    lng: number;
    address?: any;
  } | null>(null);
  const [locationError, setLocationError] = useState("");

  // Cultivation State
  const [selectedCrops, setSelectedCrops] = useState<string[]>([]);

  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        router.push("/auth");
      } else {
        setUser(currentUser);
        setIsLoading(false);
      }
    });
    return () => unsubscribe();
  }, [router]);

  useEffect(() => {
    if (selectedState) {
      setCities(indianStatesAndCities[selectedState] || []);
      setSelectedCity("");
    } else {
      setCities([]);
    }
  }, [selectedState]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !user ||
      !propertyName ||
      !propertyType ||
      !soilType ||
      !selectedState ||
      !selectedCity ||
      !propertyNumber ||
      !ownerAddress ||
      !propertyAddress ||
      !pincode ||
      !totalArea ||
      !divisions
    ) {
      toast.error("Please fill in all fields.");
      return;
    }

    // Pincode Validation
    const validation = validatePincode(selectedState, selectedCity, pincode);
    if (!validation.isValid) {
      toast.error(validation.message);
      return;
    }

    setIsSubmitting(true);

    try {
      await addDoc(collection(db, "properties"), {
        userId: user.uid,
        name: propertyName,
        type: propertyType,
        soilType: soilType,
        propertyNumber: propertyNumber,
        ownerAddress: ownerAddress,
        propertyAddress: propertyAddress,
        pincode: pincode,
        state: selectedState,
        city: selectedCity,
        crops: selectedCrops,
        totalArea: Number(totalArea),
        divisions: Number(divisions),
        location: location,
        areaUnit: "acres",
        createdAt: serverTimestamp(),
      });

      toast.success("Property created successfully!");
      router.push("/dashboard");
    } catch (error) {
      console.error("Error creating property:", error);
      toast.error("Failed to create property.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) return null;

  return (
    <div className="relative h-screen w-full flex items-center justify-center overflow-hidden bg-black selection:bg-green-100 selection:text-green-900">
      {/* Background Video - Fixed and Higher Opacity */}
      <div className="absolute inset-0 z-0">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover opacity-60"
        >
          <source src="/bgvideo.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/60" />
      </div>

      {/* Background Decor */}
      <div className="absolute inset-0 w-full h-full pointer-events-none z-0 mix-blend-overlay">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.1 }}
          transition={{ duration: 2 }}
          className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] bg-green-500 rounded-full blur-[100px]"
        />
      </div>

      <div className="relative z-10 w-full max-w-7xl h-full p-4 md:p-6 flex flex-col justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="bg-black/40 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl flex flex-col max-h-full overflow-hidden w-full"
        >
          {/* Header Section - Fixed */}
          <div className="p-6 pb-2 border-b border-white/5 shrink-0">
            <div className="flex items-center justify-between mb-4">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 text-white/40 hover:text-white transition-colors text-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Dashboard
              </Link>
              <div className="flex items-center gap-2 text-green-400">
                <Leaf className="w-5 h-5" />
                <span className="font-semibold tracking-wide text-sm">
                  NEW PROPERTY
                </span>
              </div>
            </div>

            <div>
              <h1 className="text-2xl font-bold text-white mb-1">
                Create Property
              </h1>
              <div className="flex items-center gap-4">
                <p className="text-white/60 text-sm">
                  {step === 1
                    ? "Step 1: Property Details"
                    : step === 2
                      ? "Step 2: Location Details"
                      : step === 3
                        ? "Step 3: Cultivation Details"
                        : "Step 4: Exact Landmark"}
                </p>
                <div className="flex gap-1 h-1 w-48 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${
                      step >= 1 ? "w-1/4 bg-green-500" : "w-0"
                    }`}
                  />
                  <div
                    className={`h-full transition-all duration-500 ${
                      step >= 2 ? "w-1/4 bg-green-500" : "w-0"
                    }`}
                  />
                  <div
                    className={`h-full transition-all duration-500 ${
                      step >= 3 ? "w-1/4 bg-green-500" : "w-0"
                    }`}
                  />
                  <div
                    className={`h-full transition-all duration-500 ${
                      step >= 4 ? "w-1/4 bg-green-500" : "w-0"
                    }`}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Scrollable Form Section */}
          <div className="flex-1 overflow-y-auto p-6 pb-24 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
            <form onSubmit={handleSubmit} className="space-y-6">
              <AnimatePresence mode="wait">
                {step === 1 && (
                  <motion.div
                    key="step1"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="space-y-6"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-white/80 ml-1">
                          Property Name
                        </label>
                        <input
                          type="text"
                          value={propertyName}
                          onChange={(e) => setPropertyName(e.target.value)}
                          placeholder="e.g. Green Valley Farm"
                          className="w-full bg-white/5 border border-white/10 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-green-500/50 focus:bg-white/10 transition-all font-medium placeholder:text-white/20"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-white/80 ml-1">
                          Total Property Area (Acres)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={totalArea}
                          onChange={(e) => setTotalArea(e.target.value)}
                          placeholder="e.g. 5.5"
                          className="w-full bg-white/5 border border-white/10 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-green-500/50 focus:bg-white/10 transition-all font-medium placeholder:text-white/20"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-white/80 ml-1">
                          Property Number (ID)
                        </label>
                        <input
                          type="text"
                          value={propertyNumber}
                          onChange={(e) => setPropertyNumber(e.target.value)}
                          placeholder="e.g. TAX-2024-XY"
                          className="w-full bg-white/5 border border-white/10 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-green-500/50 focus:bg-white/10 transition-all font-medium placeholder:text-white/20"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-white/80 ml-1">
                          Property Type
                        </label>
                        <div className="relative">
                          <select
                            value={propertyType}
                            onChange={(e) => setPropertyType(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 text-white rounded-lg px-3 py-2.5 text-sm appearance-none focus:outline-none focus:border-green-500/50 focus:bg-white/10 transition-all font-medium"
                          >
                            <option
                              value="Irrigated Land (Bagayat)"
                              className="bg-zinc-900"
                            >
                              Irrigated Land (Bagayat)
                            </option>
                            <option
                              value="Rainfed Land (Jirayat)"
                              className="bg-zinc-900"
                            >
                              Rainfed Land (Jirayat)
                            </option>
                            <option
                              value="Orchard (Bagh)"
                              className="bg-zinc-900"
                            >
                              Orchard (Bagh)
                            </option>
                            <option value="Plantation" className="bg-zinc-900">
                              Plantation
                            </option>
                            <option
                              value="Pasture (Gairan)"
                              className="bg-zinc-900"
                            >
                              Pasture (Gairan)
                            </option>
                            <option
                              value="Farmhouse Plot"
                              className="bg-zinc-900"
                            >
                              Farmhouse Plot
                            </option>
                            <option
                              value="Wasteland (Padik)"
                              className="bg-zinc-900"
                            >
                              Wasteland (Padik)
                            </option>
                            <option value="Bastu Shali" className="bg-zinc-900">
                              Bastu Shali
                            </option>
                          </select>
                          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-white/40">
                            <Building className="w-3.5 h-3.5" />
                          </div>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-white/80 ml-1">
                          Soil Type
                        </label>
                        <div className="relative">
                          <select
                            value={soilType}
                            onChange={(e) => setSoilType(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 text-white rounded-lg px-3 py-2.5 text-sm appearance-none focus:outline-none focus:border-green-500/50 focus:bg-white/10 transition-all font-medium"
                          >
                            <option
                              value=""
                              disabled
                              className="bg-zinc-900 text-white/50"
                            >
                              Select Soil Type
                            </option>
                            {INDIAN_SOIL_TYPES.map((soil) => (
                              <option
                                key={soil}
                                value={soil}
                                className="bg-zinc-900"
                              >
                                {soil}
                              </option>
                            ))}
                          </select>
                          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-white/40">
                            <Leaf className="w-3.5 h-3.5" />
                          </div>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-white/80 ml-1">
                          Number of Divisions
                        </label>
                        <input
                          type="number"
                          value={divisions}
                          onChange={(e) => setDivisions(e.target.value)}
                          placeholder="e.g. 3"
                          className="w-full bg-white/5 border border-white/10 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-green-500/50 focus:bg-white/10 transition-all font-medium placeholder:text-white/20"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end pt-4">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        disabled={
                          !propertyName ||
                          !totalArea ||
                          !propertyNumber ||
                          !soilType ||
                          !divisions
                        }
                        className="bg-green-600 hover:bg-green-500 text-white px-8 py-3 rounded-xl transition-all flex items-center gap-2 text-sm font-semibold disabled:opacity-50"
                      >
                        Next Step
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    key="step2"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    {/* Section 2: Addresses */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-white/80 ml-1">
                          Owner Address
                        </label>
                        <textarea
                          value={ownerAddress}
                          onChange={(e) => setOwnerAddress(e.target.value)}
                          placeholder="Permanent residential address..."
                          rows={2}
                          className="w-full bg-white/5 border border-white/10 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-green-500/50 focus:bg-white/10 transition-all font-medium placeholder:text-white/20 resize-none"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-white/80 ml-1">
                          Property Address
                        </label>
                        <textarea
                          value={propertyAddress}
                          onChange={(e) => setPropertyAddress(e.target.value)}
                          placeholder="Physical location of the property..."
                          rows={2}
                          className="w-full bg-white/5 border border-white/10 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-green-500/50 focus:bg-white/10 transition-all font-medium placeholder:text-white/20 resize-none"
                        />
                      </div>
                    </div>

                    {/* Section 3: Location Details */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-white/80 ml-1">
                          State
                        </label>
                        <div className="relative">
                          <select
                            value={selectedState}
                            onChange={(e) => setSelectedState(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 text-white rounded-lg px-3 py-2.5 text-sm appearance-none focus:outline-none focus:border-green-500/50 focus:bg-white/10 transition-all font-medium"
                          >
                            <option
                              value=""
                              disabled
                              className="bg-zinc-900 text-white/50"
                            >
                              State
                            </option>
                            {Object.keys(indianStatesAndCities)
                              .sort()
                              .map((state) => (
                                <option
                                  key={state}
                                  value={state}
                                  className="bg-zinc-900 text-white"
                                >
                                  {state}
                                </option>
                              ))}
                          </select>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-white/80 ml-1">
                          City
                        </label>
                        <div className="relative">
                          <select
                            value={selectedCity}
                            onChange={(e) => setSelectedCity(e.target.value)}
                            disabled={!selectedState}
                            className="w-full bg-white/5 border border-white/10 text-white rounded-lg px-3 py-2.5 text-sm appearance-none focus:outline-none focus:border-green-500/50 focus:bg-white/10 transition-all font-medium disabled:opacity-50"
                          >
                            <option
                              value=""
                              disabled
                              className="bg-zinc-900 text-white/50"
                            >
                              City
                            </option>
                            {cities.sort().map((city) => (
                              <option
                                key={city}
                                value={city}
                                className="bg-zinc-900 text-white"
                              >
                                {city}
                              </option>
                            ))}
                          </select>
                          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-white/40">
                            <MapPin className="w-3.5 h-3.5" />
                          </div>
                        </div>
                      </div>
                      <div className="space-y-1.5 relative">
                        <label className="text-xs font-medium text-white/80 ml-1">
                          Pincode
                        </label>
                        <input
                          type="text"
                          value={pincode}
                          disabled={!selectedState || !selectedCity}
                          onChange={(e) => {
                            const val = e.target.value
                              .replace(/\D/g, "")
                              .slice(0, 6);
                            setPincode(val);

                            if (val.length === 6 && selectedState) {
                              const check = validatePincode(
                                selectedState,
                                selectedCity,
                                val,
                              );
                              if (!check.isValid) {
                                setPincodeError(
                                  check.message || "Invalid Pincode",
                                );
                                toast.error(check.message || "Invalid Pincode");
                              } else {
                                setPincodeError("");
                              }
                            } else {
                              setPincodeError("");
                            }
                          }}
                          placeholder={
                            !selectedState || !selectedCity
                              ? "Select City first..."
                              : "e.g. 411057"
                          }
                          className={`w-full bg-white/5 border ${pincodeError ? "border-red-500/50 focus:border-red-500" : "border-white/10 focus:border-green-500/50"} text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:bg-white/10 transition-all font-medium placeholder:text-white/20 disabled:opacity-50 disabled:cursor-not-allowed`}
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-4 pt-4">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-white py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 text-sm font-semibold"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        disabled={
                          !ownerAddress ||
                          !propertyAddress ||
                          !selectedState ||
                          !selectedCity ||
                          !pincode ||
                          !!pincodeError
                        }
                        className="flex-[2] bg-green-600 hover:bg-green-500 text-white font-semibold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 text-sm"
                      >
                        Next Step
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div
                    key="step3"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    {/* Section 4: Cultivation Details */}
                    <div className="space-y-3 pt-4 border-t border-white/5">
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-xs font-medium text-white/80 ml-1">
                          Crops / Cultivation (Select all that apply)
                        </label>
                        {selectedCrops.length > 0 && (
                          <span className="text-[10px] text-green-400 font-mono bg-green-500/10 px-2 py-0.5 rounded-full border border-green-500/20">
                            {selectedCrops.length} selected
                          </span>
                        )}
                      </div>

                      {/* Selected Crops Preview Chips */}
                      <AnimatePresence>
                        {selectedCrops.length > 0 && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="flex flex-wrap gap-1.5 mb-2 p-2 bg-white/5 rounded-lg border border-white/10"
                          >
                            {selectedCrops.map((crop) => (
                              <motion.span
                                key={crop}
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.8, opacity: 0 }}
                                className="inline-flex items-center gap-1 bg-green-500/20 border border-green-500/30 text-green-300 text-[10px] font-semibold px-2 py-1 rounded-md"
                                onClick={() =>
                                  setSelectedCrops((prev) =>
                                    prev.filter((c) => c !== crop),
                                  )
                                }
                              >
                                {crop}
                                <X className="w-2.5 h-2.5 hover:text-white transition-colors cursor-pointer" />
                              </motion.span>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Checkbox Grid - Fixed Height Scroll */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 max-h-[150px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                        {INDIAN_CROPS.map((crop) => {
                          const isSelected = selectedCrops.includes(crop);
                          return (
                            <label
                              key={crop}
                              className={`relative flex items-center gap-2 p-2 rounded-lg border transition-all cursor-pointer select-none group ${
                                isSelected
                                  ? "bg-green-500/10 border-green-500/50 shadow-[0_0_15px_-3px_rgba(34,197,94,0.2)]"
                                  : "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20"
                              }`}
                            >
                              <div
                                className={`relative flex items-center justify-center w-4 h-4 rounded border transition-all ${
                                  isSelected
                                    ? "bg-green-500 border-green-500"
                                    : "bg-transparent border-white/30 group-hover:border-white/50"
                                }`}
                              >
                                {isSelected && (
                                  <Check className="w-2.5 h-2.5 text-black stroke-[3]" />
                                )}
                                <input
                                  type="checkbox"
                                  className="absolute inset-0 opacity-0 cursor-pointer"
                                  checked={isSelected}
                                  onChange={() => {
                                    setSelectedCrops((prev) =>
                                      isSelected
                                        ? prev.filter((c) => c !== crop)
                                        : [...prev, crop],
                                    );
                                  }}
                                />
                              </div>
                              <span
                                className={`text-xs font-medium transition-colors ${
                                  isSelected
                                    ? "text-green-300"
                                    : "text-white/70 group-hover:text-white"
                                }`}
                              >
                                {crop}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 pt-4">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-white py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 text-sm font-semibold"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={() => setStep(4)}
                        disabled={selectedCrops.length === 0}
                        className="flex-[2] bg-green-600 hover:bg-green-500 text-white font-semibold py-3.5 rounded-xl transition-all hover:shadow-lg hover:shadow-green-500/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm"
                      >
                        Next Step
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                )}

                {step === 4 && (
                  <motion.div
                    key="step4"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    <div className="space-y-4">
                      <div className="border border-green-500/20 bg-green-500/10 rounded-lg p-4">
                        <p className="text-sm text-green-300">
                          Please verify your location on the map. The city and
                          state must match your entered details:{" "}
                          <span className="font-semibold text-white">
                            {selectedCity}, {selectedState}
                          </span>
                        </p>
                      </div>

                      <LocationPicker
                        onLocationSelect={(loc) => {
                          setLocation(loc);
                          if (loc.address) {
                            const mapCity = (
                              loc.address.city || ""
                            ).toLowerCase();
                            const mapState = (
                              loc.address.state || ""
                            ).toLowerCase();
                            const formCity = selectedCity.toLowerCase();
                            const formState = selectedState.toLowerCase();
                            const isCityMatch =
                              mapCity.includes(formCity) ||
                              formCity.includes(mapCity);
                            const isStateMatch =
                              mapState.includes(formState) ||
                              formState.includes(mapState);

                            if (!isCityMatch || !isStateMatch) {
                              setLocationError(
                                `Location mismatch! Map is in ${
                                  loc.address.city || "Unknown"
                                }, ${
                                  loc.address.state || "Unknown"
                                }. Please select a location in ${selectedCity}, ${selectedState}.`,
                              );
                            } else {
                              setLocationError("");
                            }
                          } else {
                            setLocationError("");
                          }
                        }}
                      />
                      {locationError && (
                        <p className="text-red-400 text-sm mt-2 font-medium bg-red-500/10 p-2 rounded border border-red-500/20">
                          {locationError}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-4 pt-4">
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-white py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 text-sm font-semibold"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        Back
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting || !location || !!locationError}
                        className="flex-[2] bg-green-600 hover:bg-green-500 text-white font-semibold py-3.5 rounded-xl transition-all hover:shadow-lg hover:shadow-green-500/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Creating...
                          </>
                        ) : (
                          "Create Property"
                        )}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
