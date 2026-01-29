"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState, useCallback } from "react";
import {
  TrendingUp,
  Droplets,
  Thermometer,
  Sprout,
  AlertTriangle,
  Target,
  Activity,
  ArrowUpRight,
  Loader2,
  RefreshCw,
  Clock as ClockIcon,
  MapPin,
  ArrowLeft,
  ChevronRight,
  Sparkles,
  Scale,
  ShieldCheck,
  LineChart,
  Wind,
  CloudRain,
  Sun,
  Cloudy,
  FlaskConical,
  Pickaxe,
  CheckCircle2,
  Download,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { collection, query, where, getDocs } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { generateYieldAnalysisPDF } from "@/lib/generatePDF";

// Helper function to generate random data points around a baseline
const generateHealthData = (baseline: number, variance: number = 10) => {
  return Array.from({ length: 10 }, (_, i) => {
    const randomVariation = (Math.random() - 0.5) * variance;
    return {
      point: i + 1,
      value: Math.max(0, Math.min(100, baseline + randomVariation)),
    };
  });
};

const getChartAverage = (data: { value: number }[]) => {
  if (!data || data.length === 0) return 0;
  return data.reduce((acc, curr) => acc + curr.value, 0) / data.length;
};

interface YieldData {
  time_bucket: string;
  farm_state: {
    fertilityScore: number;
    pestRiskScore: number;
    soil: {
      moisture: number;
      temperature: number;
    };
    location?: {
      lat: number;
      lng: number;
    } | null;
  };
  baseline_yield_kg: number;
  monte_carlo: {
    mean: number;
    p10: number;
    p50: number;
    p90: number;
  };
  llm_prediction: number;
  confidence: number;
  anomalies: string[];
  suggestions?: {
    is_suitable: boolean;
    suitability_reason: string;
    suggested_fertilizers: string[];
    suggested_insecticides: string[];
    suggested_practices: string[];
    suggested_seeds: string[];
  };
  weather?: {
    current: {
      temp_c: number;
      condition: {
        text: string;
        icon: string;
      };
      wind_kph: number;
      humidity: number;
      cloud: number;
      feelslike_c: number;
      vis_km: number;
      uv: number;
    };
    location: {
      name: string;
      region: string;
    };
  } | null;
}

interface Plot {
  id: string;
  name: string;
  totalArea: string;
  unit?: string;
  soilType?: string;
  location?: {
    lat: number;
    lng: number;
    address?: any;
  };
}

const steps = [
  { id: 1, title: "Select Plot" },
  { id: 2, title: "Analyze Weather" },
  { id: 3, title: "Yield Forecast" },
];

export default function YieldEstimatePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // Wizard State
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [plots, setPlots] = useState<Plot[]>([]);
  const [selectedPlotId, setSelectedPlotId] = useState<string>("");
  const [selectedPlot, setSelectedPlot] = useState<Plot | null>(null);

  // Form Data
  const [cropType, setCropType] = useState<string>("");
  const [data, setData] = useState<YieldData | null>(null);
  const [weatherData, setWeatherData] = useState<any>(null);
  const [pestAffectedArea, setPestAffectedArea] = useState<number>(0);

  // Other State
  const [currentTime, setCurrentTime] = useState(new Date());
  const [mounted, setMounted] = useState(false);
  const [chartData, setChartData] = useState<{
    moisture: { point: number; value: number }[];
    temperature: { point: number; value: number }[];
    nitrogen: { point: number; value: number }[];
  } | null>(null);

  const title = "Harvest Predictor";
  const subTitle =
    "Smart yield estimates based on your land and real-time conditions.";

  // Simplified Terminology
  const conditionsLabel = "Growing Conditions";
  const predictionLabel = "Yield Estimates";
  const alertsLabel = "Field Health";

  // Mount effect
  useEffect(() => {
    setMounted(true);
  }, []);

  // Auth Check
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.push("/auth");
      } else {
        setUser(user);
        setIsAuthLoading(false);
      }
    });
    return () => unsubscribe();
  }, [router]);

  // Fetch Plots
  useEffect(() => {
    const fetchPlots = async () => {
      if (!user) return;
      try {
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
      } catch (error) {
        console.error("Error fetching plots:", error);
      }
    };
    fetchPlots();
  }, [user]);

  // Handle Plot Selection
  const handlePlotSelect = (plotId: string) => {
    setSelectedPlotId(plotId);
    const plot = plots.find((p) => p.id === plotId) || null;
    setSelectedPlot(plot);
  };

  // Fetch Weather for Step 2
  useEffect(() => {
    if (currentStep === 2 && selectedPlot?.location) {
      const fetchWeather = async () => {
        try {
          const res = await fetch(
            `http://api.weatherapi.com/v1/current.json?key=${process.env.NEXT_PUBLIC_WEATHER_API_KEY}&q=${selectedPlot.location!.lat},${selectedPlot.location!.lng}&aqi=no`,
          );
          const data = await res.json();
          setWeatherData(data);
        } catch (err) {
          console.error("Weather fetch failed:", err);
        }
      };
      fetchWeather();
    }
  }, [currentStep, selectedPlot]);

  // Chart Calibration
  useEffect(() => {
    if (!data) return;

    const updateCharts = () => {
      setChartData({
        moisture: generateHealthData(data.farm_state.soil.moisture, 25),
        temperature: generateHealthData(data.farm_state.soil.temperature, 8),
        nitrogen: generateHealthData(data.farm_state.fertilityScore * 100, 20),
      });
    };

    if (!chartData) updateCharts();
    const interval = setInterval(updateCharts, 10000);
    return () => clearInterval(interval);
  }, [data, chartData]);

  // Clock effect
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Pest Affected Area - Set once per plot selection (changes only on refresh)
  useEffect(() => {
    if (!selectedPlot || !selectedPlot.totalArea) {
      setPestAffectedArea(0);
      return;
    }

    const totalArea = parseFloat(selectedPlot.totalArea);
    if (isNaN(totalArea) || totalArea <= 0) {
      setPestAffectedArea(0);
      return;
    }

    const maxPestArea = Math.floor(totalArea * 0.9);
    const minPestArea = 1;

    if (maxPestArea < minPestArea) {
      setPestAffectedArea(minPestArea);
      return;
    }

    // Generate random whole number between 1 and 90% of total area
    // This value stays constant until plot changes or page refreshes
    const randomPestArea =
      Math.floor(Math.random() * (maxPestArea - minPestArea + 1)) + minPestArea;
    setPestAffectedArea(randomPestArea);
  }, [selectedPlot]);

  const handleCalculate = async () => {
    if (!selectedPlot || !cropType) return;

    setLoading(true);
    try {
      const area = selectedPlot.totalArea || "0";
      // Assuming 'acres' as default/forced unit as per previous requirements
      const unit = "acres";
      const soil = selectedPlot.soilType?.toLowerCase() || "alluvial";

      let url = `/api/estimate-yield?area=${area}&unit=${unit}&crop=${cropType}&soil=${soil}&pestArea=${pestAffectedArea}`;
      if (selectedPlot.location) {
        url += `&lat=${selectedPlot.location.lat}&lng=${selectedPlot.location.lng}`;
      }

      const res = await fetch(url);
      const json = await res.json();
      setData(json);
      // Wait a bit to show loading state
      await new Promise((resolve) => setTimeout(resolve, 800));
    } catch (error) {
      console.error("Failed to fetch yield data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (currentStep < 3) setCurrentStep((curr) => curr + 1);
  };

  const handleBack = () => {
    if (currentStep > 1) setCurrentStep((curr) => curr - 1);
  };

  const handleExportPDF = () => {
    if (!data || !selectedPlot) return;

    const plotInfo = {
      name: selectedPlot.name || "Unknown Plot",
      area: selectedPlot.totalArea || "0",
      soilType: selectedPlot.soilType || "Unknown",
      cropType: cropType || "Unknown",
    };

    const pdf = generateYieldAnalysisPDF(data, plotInfo);
    const filename = `${selectedPlot.name.replace(/\s+/g, "_")}_${cropType}_Analysis_${new Date().getFullYear()}.pdf`;
    pdf.save(filename);
  };

  if (isAuthLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-black text-white">
        <Loader2 className="w-10 h-10 animate-spin text-green-500" />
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
          className="w-full h-full object-cover opacity-50 mix-blend-screen"
        >
          <source src="/bgvideo.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-br from-black via-black/40 to-emerald-950/20" />
      </div>

      <div className="relative z-10 h-full flex flex-col container max-w-[95%] mx-auto px-6 py-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => (window.location.href = "/dashboard")}
            className="group relative flex items-center gap-3 px-6 py-2 rounded-full bg-white/[0.03] backdrop-blur-md border border-white/10 hover:border-green-500/40 hover:bg-green-500/5 transition-all duration-500"
          >
            <ArrowLeft className="w-4 h-4 text-green-400 group-hover:-translate-x-1 transition-transform" />
            <span className="text-xs font-bold uppercase tracking-[0.2em]">
              Dashboard
            </span>
          </button>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 px-5 py-2 bg-white/[0.03] backdrop-blur-md border border-white/10 rounded-full">
              <ClockIcon className="w-4 h-4 text-green-400" />
              <span className="text-sm font-mono font-bold">
                {mounted
                  ? currentTime.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })
                  : "00:00:00"}
              </span>
            </div>
          </div>
        </div>

        {/* Title */}
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-extralight tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-white to-green-100/50">
            {title}
          </h1>
          <p className="text-white/30 text-sm mt-1 max-w-xl mx-auto">
            {subTitle}
          </p>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 -mx-4 px-4">
          {!data && !loading ? (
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
                    {i < steps.length - 1 && (
                      <div
                        className={`w-12 h-1 rounded-full transition-all duration-500 ${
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
                className="w-full max-w-5xl backdrop-blur-2xl bg-white/[0.02] border border-white/10 rounded-3xl p-8 shadow-2xl space-y-8"
              >
                {/* Step 1: Select Plot */}
                {currentStep === 1 && (
                  <div className="space-y-8">
                    <div className="text-center space-y-2">
                      <h2 className="text-2xl font-light">Select Your Plot</h2>
                      <p className="text-white/40">
                        Choose a plot to automatically fetch soil & area details
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                      <div className="space-y-2">
                        <label className="text-xs text-white/50 font-bold uppercase tracking-wider ml-1">
                          Select Plot
                        </label>
                        <Select
                          value={selectedPlotId}
                          onValueChange={handlePlotSelect}
                        >
                          <SelectTrigger className="w-full bg-white/5 border-white/10 h-16 rounded-2xl text-lg font-light">
                            <SelectValue placeholder="Choose a plot..." />
                          </SelectTrigger>
                          <SelectContent className="bg-zinc-900 border-white/10 text-white rounded-xl">
                            {plots.map((plot) => (
                              <SelectItem key={plot.id} value={plot.id}>
                                {plot.name}
                              </SelectItem>
                            ))}
                            {plots.length === 0 && (
                              <div className="p-4 text-center text-sm text-white/40">
                                No plots found. Create one in dashboard first.
                              </div>
                            )}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs text-white/50 font-bold uppercase tracking-wider ml-1">
                          Total Area (Acres)
                        </label>
                        <div className="h-16 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center px-4 text-white/60 text-lg cursor-not-allowed">
                          {selectedPlot?.totalArea || "---"}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs text-white/50 font-bold uppercase tracking-wider ml-1">
                          Soil Type
                        </label>
                        <div className="h-16 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center px-4 text-white/60 text-lg capitalize cursor-not-allowed">
                          {selectedPlot?.soilType || "---"}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs text-white/50 font-bold uppercase tracking-wider ml-1 flex items-center gap-2">
                          Pest Affected Area
                          {pestAffectedArea > 0 && (
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500"></span>
                            </span>
                          )}
                        </label>
                        <div className="h-16 rounded-2xl bg-orange-500/5 border border-orange-500/20 flex items-center px-4 text-orange-400 text-lg font-bold">
                          {pestAffectedArea > 0
                            ? `${pestAffectedArea} acres`
                            : "---"}
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end pt-4">
                      <Button
                        onClick={handleNext}
                        disabled={!selectedPlot}
                        className="bg-green-600 hover:bg-green-500 text-white px-8 h-14 rounded-2xl text-lg font-medium transition-all flex items-center gap-2"
                      >
                        Analyze Weather <ArrowUpRight className="w-5 h-5" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* Step 2: Weather Analysis */}
                {currentStep === 2 && (
                  <div className="space-y-8">
                    <div className="text-center space-y-2">
                      <h2 className="text-2xl font-light">Weather Analysis</h2>
                      <p className="text-white/40">
                        Real-time conditions for{" "}
                        {selectedPlot?.location
                          ? `${selectedPlot.location.lat.toFixed(2)}°N, ${selectedPlot.location.lng.toFixed(2)}°E`
                          : "Selected Location"}
                      </p>
                    </div>

                    {!weatherData ? (
                      <div className="flex flex-col items-center justify-center py-12 gap-4">
                        <Loader2 className="w-8 h-8 animate-spin text-green-500" />
                        <p className="text-sm text-white/40">
                          Fetching weather data...
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-3">
                          <div className="w-12 h-12 bg-amber-500/10 rounded-full flex items-center justify-center text-amber-400">
                            <Sun className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="text-[10px] text-white/30 uppercase tracking-widest font-bold">
                              Temperature
                            </p>
                            <p className="text-2xl font-light">
                              {weatherData.current.temp_c}°C
                            </p>
                          </div>
                        </div>
                        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-3">
                          <div className="w-12 h-12 bg-blue-500/10 rounded-full flex items-center justify-center text-blue-400">
                            <Wind className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="text-[10px] text-white/30 uppercase tracking-widest font-bold">
                              Wind Speed
                            </p>
                            <p className="text-2xl font-light">
                              {weatherData.current.wind_kph} km/h
                            </p>
                          </div>
                        </div>
                        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-3">
                          <div className="w-12 h-12 bg-indigo-500/10 rounded-full flex items-center justify-center text-indigo-400">
                            <CloudRain className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="text-[10px] text-white/30 uppercase tracking-widest font-bold">
                              Humidity
                            </p>
                            <p className="text-2xl font-light">
                              {weatherData.current.humidity}%
                            </p>
                          </div>
                        </div>
                        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-3">
                          <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-400">
                            <Cloudy className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="text-[10px] text-white/30 uppercase tracking-widest font-bold">
                              Condition
                            </p>
                            <p className="text-lg font-light line-clamp-1">
                              {weatherData.current.condition.text}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex justify-between pt-4">
                      <Button
                        variant="ghost"
                        onClick={handleBack}
                        className="text-white/40 hover:text-white px-6 h-14 rounded-2xl"
                      >
                        Back
                      </Button>
                      <Button
                        onClick={handleNext}
                        className="bg-green-600 hover:bg-green-500 text-white px-8 h-14 rounded-2xl text-lg font-medium transition-all flex items-center gap-2"
                      >
                        Select Crop <ArrowUpRight className="w-5 h-5" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* Step 3: Crop Selection */}
                {currentStep === 3 && (
                  <div className="space-y-8">
                    <div className="text-center space-y-2">
                      <h2 className="text-2xl font-light">Final Step</h2>
                      <p className="text-white/40">
                        Select the crop you plan to cultivate
                      </p>
                    </div>

                    <div className="max-w-md mx-auto py-8">
                      <div className="space-y-3">
                        <label className="text-xs text-white/50 font-bold uppercase tracking-wider ml-1">
                          Crop Type
                        </label>
                        <Select value={cropType} onValueChange={setCropType}>
                          <SelectTrigger className="w-full bg-white/5 border-white/10 h-16 rounded-2xl text-lg font-light">
                            <SelectValue placeholder="Select crop..." />
                          </SelectTrigger>
                          <SelectContent className="bg-zinc-900 border-white/10 text-white rounded-xl">
                            <SelectItem value="rice">Rice</SelectItem>
                            <SelectItem value="wheat">Wheat</SelectItem>
                            <SelectItem value="cotton">Cotton</SelectItem>
                            <SelectItem value="sugarcane">Sugarcane</SelectItem>
                            <SelectItem value="maize">Maize (Corn)</SelectItem>
                            <SelectItem value="soybean">Soybean</SelectItem>
                            <SelectItem value="potato">Potato</SelectItem>
                            <SelectItem value="tomato">Tomato</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="flex justify-between pt-4">
                      <Button
                        variant="ghost"
                        onClick={handleBack}
                        className="text-white/40 hover:text-white px-6 h-14 rounded-2xl"
                      >
                        Back
                      </Button>
                      <Button
                        onClick={handleCalculate}
                        disabled={!cropType}
                        className="bg-teal-600 hover:bg-teal-500 text-white px-10 h-14 rounded-2xl text-lg font-medium transition-all flex items-center gap-3 shadow-[0_0_30px_-5px_rgba(20,184,166,0.4)]"
                      >
                        <Sparkles className="w-5 h-5" />
                        Calculate Yield
                      </Button>
                    </div>
                  </div>
                )}
              </motion.div>
            </div>
          ) : loading ? (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6">
              <div className="relative">
                <div className="w-20 h-20 rounded-full border-2 border-white/10 border-t-green-500 animate-spin" />
                <Target className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 text-green-400" />
              </div>
              <div className="text-center space-y-1">
                <h3 className="text-xl font-light tracking-wide text-white/80 animate-pulse">
                  Running Simulations...
                </h3>
                <p className="text-xs font-mono text-white/20 uppercase tracking-[0.2em]">
                  Analyzing Climate & Soil
                </p>
              </div>
            </div>
          ) : (
            // Results View (Preserved Layout)
            <div className="flex flex-col items-center w-full h-full justify-center">
              <div className="w-full max-w-[70%] backdrop-blur-2xl bg-white/[0.02] border border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
                {/* Results Header */}
                <div className="bg-gradient-to-r from-green-500/10 to-transparent border-b border-white/10 px-6 py-3 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center justify-center text-green-400 shadow-lg shadow-green-500/5">
                      <TrendingUp className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-lg font-light tracking-tight text-white">
                        Harvest Forecast
                      </h2>
                      <p className="text-[10px] text-green-400/60 font-mono tracking-widest uppercase">
                        Target Cycle Estimate
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleExportPDF}
                      className="p-2 rounded-xl bg-green-500/10 border border-green-500/20 hover:bg-green-500/20 transition-all flex items-center gap-2 px-3"
                    >
                      <Download className="w-3.5 h-3.5 text-green-400" />
                      <span className="text-[10px] font-medium uppercase tracking-wider text-green-400">
                        Export PDF
                      </span>
                    </button>
                    <button
                      onClick={() => {
                        setData(null);
                        setCurrentStep(1);
                        setCropType("");
                        setSelectedPlotId("");
                        setSelectedPlot(null);
                      }}
                      className="p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all flex items-center gap-2 px-3"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span className="text-[10px] font-medium uppercase tracking-wider">
                        New Scan
                      </span>
                    </button>
                  </div>
                </div>

                <Tabs
                  defaultValue="prediction"
                  className="flex flex-col flex-1 overflow-hidden"
                >
                  <div className="px-6 py-2 border-b border-white/5 bg-white/[0.01]">
                    <TabsList className="bg-transparent gap-2 h-9 p-0 justify-start w-full overflow-x-auto no-scrollbar">
                      <TabsTrigger
                        value="prediction"
                        className="data-[state=active]:bg-green-500/10 data-[state=active]:text-green-400 px-4 py-1.5 rounded-lg transition-all text-[10px] uppercase tracking-widest font-bold border border-transparent data-[state=active]:border-green-500/20"
                      >
                        {predictionLabel}
                      </TabsTrigger>
                      <TabsTrigger
                        value="conditions"
                        className="data-[state=active]:bg-blue-500/10 data-[state=active]:text-blue-400 px-4 py-1.5 rounded-lg transition-all text-[10px] uppercase tracking-widest font-bold border border-transparent data-[state=active]:border-blue-500/20"
                      >
                        {conditionsLabel}
                      </TabsTrigger>
                      <TabsTrigger
                        value="climate"
                        className="data-[state=active]:bg-amber-500/10 data-[state=active]:text-amber-400 px-4 py-1.5 rounded-lg transition-all text-[10px] uppercase tracking-widest font-bold border border-transparent data-[state=active]:border-amber-500/20"
                      >
                        Climate
                      </TabsTrigger>
                      <TabsTrigger
                        value="suggestions"
                        className="data-[state=active]:bg-purple-500/10 data-[state=active]:text-purple-400 px-4 py-1.5 rounded-lg transition-all text-[10px] uppercase tracking-widest font-bold border border-transparent data-[state=active]:border-purple-500/20"
                      >
                        Suggestions
                      </TabsTrigger>
                    </TabsList>
                  </div>

                  <div className="p-6 overflow-y-auto custom-scrollbar">
                    <TabsContent value="suggestions" className="m-0 space-y-4">
                      {data?.suggestions && !data.suggestions.is_suitable && (
                        <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 flex items-start gap-4">
                          <div className="p-2 bg-red-500/20 rounded-xl text-red-500">
                            <AlertTriangle className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="text-red-400 font-bold mb-1 text-sm">
                              Not Recommended
                            </h3>
                            <p className="text-red-200/70 text-xs leading-relaxed">
                              {data.suggestions.suitability_reason}
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-4 space-y-3">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center text-green-400">
                              <Sprout className="w-4 h-4" />
                            </div>
                            <h3 className="text-sm font-light">Seeds</h3>
                          </div>
                          <ul className="space-y-2">
                            {data?.suggestions?.suggested_seeds
                              ?.slice(0, 3)
                              .map((seed, i) => (
                                <li
                                  key={i}
                                  className="flex items-start gap-2 text-xs text-white/70"
                                >
                                  <span className="w-1 h-1 bg-green-500 rounded-full mt-1.5 shrink-0" />
                                  {seed}
                                </li>
                              ))}
                          </ul>
                        </div>

                        <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-4 space-y-3">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-8 h-8 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-400">
                              <Pickaxe className="w-4 h-4" />
                            </div>
                            <h3 className="text-sm font-light">Practices</h3>
                          </div>
                          <ul className="space-y-2">
                            {data?.suggestions?.suggested_practices
                              ?.slice(0, 3)
                              .map((practice, i) => (
                                <li
                                  key={i}
                                  className="flex items-start gap-2 text-xs text-white/70"
                                >
                                  <span className="w-1 h-1 bg-amber-500 rounded-full mt-1.5 shrink-0" />
                                  {practice}
                                </li>
                              ))}
                          </ul>
                        </div>
                        <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-4 space-y-3">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-400">
                              <FlaskConical className="w-4 h-4" />
                            </div>
                            <h3 className="text-sm font-light">Fertilizers</h3>
                          </div>
                          <ul className="space-y-2">
                            {data?.suggestions?.suggested_fertilizers
                              ?.slice(0, 3)
                              .map((item, i) => (
                                <li
                                  key={i}
                                  className="flex items-start gap-2 text-xs text-white/70"
                                >
                                  <span className="w-1 h-1 bg-blue-500 rounded-full mt-1.5 shrink-0" />
                                  {item}
                                </li>
                              ))}
                          </ul>
                        </div>
                        <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-4 space-y-3">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-8 h-8 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-400">
                              <ShieldCheck className="w-4 h-4" />
                            </div>
                            <h3 className="text-sm font-light">Pests</h3>
                          </div>
                          <ul className="space-y-2">
                            {data?.suggestions?.suggested_insecticides
                              ?.slice(0, 3)
                              .map((item, i) => (
                                <li
                                  key={i}
                                  className="flex items-start gap-2 text-xs text-white/70"
                                >
                                  <span className="w-1 h-1 bg-rose-500 rounded-full mt-1.5 shrink-0" />
                                  {item}
                                </li>
                              ))}
                          </ul>
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="prediction" className="m-0 space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 space-y-2 flex flex-col justify-center">
                          <p className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] leading-none">
                            Standard Yield
                          </p>
                          <div className="flex items-baseline gap-2">
                            <span className="text-4xl font-light text-white">
                              {data!.baseline_yield_kg.toLocaleString()}
                            </span>
                            <span className="text-sm text-white/20 font-light">
                              kg
                            </span>
                          </div>
                          <p className="text-[10px] text-white/20 italic">
                            Based on regional avg
                          </p>
                        </div>
                        <div className="bg-gradient-to-br from-green-500/10 to-emerald-500/5 border border-green-500/20 rounded-2xl p-6 space-y-2 relative overflow-hidden flex flex-col justify-center">
                          <p className="text-[10px] font-bold text-green-400/80 uppercase tracking-[0.2em] leading-none">
                            Smart Prediction
                          </p>
                          <div className="flex items-baseline gap-2">
                            <span className="text-4xl font-bold text-green-400">
                              {(data!.llm_prediction || 0).toLocaleString()}
                            </span>
                            <span className="text-sm text-green-400/40 font-light">
                              kg
                            </span>
                          </div>
                          <p className="text-[10px] text-green-400/40 italic">
                            Confidence: {(data!.confidence * 100).toFixed(1)}%
                          </p>
                        </div>

                        <div className="bg-white/[0.02] border border-orange-500/20 rounded-2xl p-6">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                              <Thermometer className="w-4 h-4 text-orange-400" />
                              <p className="text-sm font-bold text-white/80">
                                Soil Temperature
                              </p>
                            </div>
                          </div>
                          <ResponsiveContainer width="100%" height={140}>
                            <AreaChart data={chartData?.temperature || []}>
                              <defs>
                                <linearGradient
                                  id="tempGradient"
                                  x1="0"
                                  y1="0"
                                  x2="0"
                                  y2="1"
                                >
                                  <stop
                                    offset="5%"
                                    stopColor="#f97316"
                                    stopOpacity={0.6}
                                  />
                                  <stop
                                    offset="95%"
                                    stopColor="#f97316"
                                    stopOpacity={0.1}
                                  />
                                </linearGradient>
                              </defs>
                              <CartesianGrid
                                strokeDasharray="3 3"
                                stroke="#ffffff08"
                              />
                              <XAxis
                                dataKey="point"
                                stroke="#ffffff15"
                                tick={{ fill: "#ffffff30", fontSize: 9 }}
                                axisLine={false}
                              />
                              <YAxis
                                domain={["auto", "auto"]}
                                stroke="#ffffff15"
                                tick={{ fill: "#ffffff30", fontSize: 9 }}
                                axisLine={false}
                              />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: "#1f2937dd",
                                  border: "1px solid #f9731640",
                                  borderRadius: "8px",
                                  fontSize: "11px",
                                  padding: "8px",
                                }}
                                labelStyle={{
                                  color: "#f97316",
                                  fontWeight: "bold",
                                }}
                                formatter={(value: any) => [
                                  `${Number(value).toFixed(1)}°C`,
                                  "Temp",
                                ]}
                              />
                              <ReferenceLine
                                y={getChartAverage(
                                  chartData?.temperature || [],
                                )}
                                stroke="#f97316"
                                strokeDasharray="5 5"
                                strokeWidth={1.5}
                                label={{
                                  value: "Average",
                                  fill: "#f97316aa",
                                  fontSize: 10,
                                  position: "insideTopLeft",
                                }}
                              />
                              <Area
                                type="monotone"
                                dataKey="value"
                                stroke="#f97316"
                                strokeWidth={2.5}
                                fill="url(#tempGradient)"
                              />
                            </AreaChart>
                          </ResponsiveContainer>
                          <p className="text-2xl font-bold text-orange-400 mt-2 text-center">
                            {data!.farm_state.soil.temperature.toFixed(1)}°C
                          </p>
                        </div>

                        <div className="bg-white/[0.02] border border-emerald-500/20 rounded-2xl p-6">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                              <Sprout className="w-4 h-4 text-emerald-400" />
                              <p className="text-sm font-bold text-white/80">
                                Soil Nitrogen
                              </p>
                            </div>
                            <span
                              className={`text-xs px-2 py-1 rounded-full ${data!.farm_state.fertilityScore > 0.7 ? "bg-emerald-500/20 text-emerald-400" : data!.farm_state.fertilityScore > 0.5 ? "bg-yellow-500/20 text-yellow-400" : "bg-rose-500/20 text-rose-400"}`}
                            >
                              {data!.farm_state.fertilityScore > 0.7
                                ? "Optimal"
                                : data!.farm_state.fertilityScore > 0.5
                                  ? "Moderate"
                                  : "Low"}
                            </span>
                          </div>
                          <ResponsiveContainer width="100%" height={140}>
                            <AreaChart data={chartData?.nitrogen || []}>
                              <defs>
                                <linearGradient
                                  id="nitrogenGradient"
                                  x1="0"
                                  y1="0"
                                  x2="0"
                                  y2="1"
                                >
                                  <stop
                                    offset="5%"
                                    stopColor="#10b981"
                                    stopOpacity={0.6}
                                  />
                                  <stop
                                    offset="95%"
                                    stopColor="#10b981"
                                    stopOpacity={0.1}
                                  />
                                </linearGradient>
                              </defs>
                              <CartesianGrid
                                strokeDasharray="3 3"
                                stroke="#ffffff08"
                              />
                              <XAxis
                                dataKey="point"
                                stroke="#ffffff15"
                                tick={{ fill: "#ffffff30", fontSize: 9 }}
                                axisLine={false}
                              />
                              <YAxis
                                domain={[0, 100]}
                                stroke="#ffffff15"
                                tick={{ fill: "#ffffff30", fontSize: 9 }}
                                axisLine={false}
                              />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: "#1f2937dd",
                                  border: "1px solid #10b98140",
                                  borderRadius: "8px",
                                  fontSize: "11px",
                                  padding: "8px",
                                }}
                                labelStyle={{
                                  color: "#10b981",
                                  fontWeight: "bold",
                                }}
                                formatter={(value: any) => [
                                  `${Number(value).toFixed(1)} mg/kg`,
                                  "Nitrogen",
                                ]}
                              />
                              <ReferenceLine
                                y={getChartAverage(chartData?.nitrogen || [])}
                                stroke="#10b981"
                                strokeDasharray="5 5"
                                strokeWidth={1.5}
                                label={{
                                  value: "Average",
                                  fill: "#10b981aa",
                                  fontSize: 10,
                                  position: "insideTopLeft",
                                }}
                              />
                              <Area
                                type="monotone"
                                dataKey="value"
                                stroke="#10b981"
                                strokeWidth={2.5}
                                fill="url(#nitrogenGradient)"
                              />
                            </AreaChart>
                          </ResponsiveContainer>
                          <p className="text-2xl font-bold text-emerald-400 mt-2 text-center">
                            {(data!.farm_state.fertilityScore * 100).toFixed(1)}{" "}
                            mg/kg
                          </p>
                        </div>
                      </div>
                      {data!.anomalies && data!.anomalies.length > 0 && (
                        <div className="mt-6 pt-6 border-t border-white/10">
                          <h4 className="text-xs font-bold text-rose-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4" /> Health Alerts
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {data!.anomalies.map((anomaly, i) => (
                              <div
                                key={i}
                                className="flex gap-3 p-4 bg-rose-500/5 rounded-xl border border-rose-500/10"
                              >
                                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                                <p className="text-rose-100/90 text-xs leading-relaxed">
                                  {anomaly}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="conditions" className="m-0 space-y-4">
                      <div className="grid grid-cols-3 gap-4">
                        <div className="bg-white/[0.02] border border-blue-500/20 rounded-2xl p-6">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                              <Droplets className="w-4 h-4 text-blue-400" />
                              <p className="text-sm font-bold text-white/80">
                                Soil Moisture
                              </p>
                            </div>
                            <span
                              className={`text-xs px-2 py-1 rounded-full ${
                                data!.farm_state.soil.moisture > 70
                                  ? "bg-blue-500/20 text-blue-400"
                                  : data!.farm_state.soil.moisture > 40
                                    ? "bg-yellow-500/20 text-yellow-400"
                                    : "bg-rose-500/20 text-rose-400"
                              }`}
                            >
                              {data!.farm_state.soil.moisture > 70
                                ? "Optimal"
                                : data!.farm_state.soil.moisture > 40
                                  ? "Moderate"
                                  : "Low"}
                            </span>
                          </div>
                          <ResponsiveContainer width="100%" height={140}>
                            <AreaChart data={chartData?.moisture || []}>
                              <defs>
                                <linearGradient
                                  id="moistureGradient"
                                  x1="0"
                                  y1="0"
                                  x2="0"
                                  y2="1"
                                >
                                  <stop
                                    offset="5%"
                                    stopColor="#3b82f6"
                                    stopOpacity={0.6}
                                  />
                                  <stop
                                    offset="95%"
                                    stopColor="#3b82f6"
                                    stopOpacity={0.1}
                                  />
                                </linearGradient>
                              </defs>
                              <CartesianGrid
                                strokeDasharray="3 3"
                                stroke="#ffffff08"
                              />
                              <XAxis
                                dataKey="point"
                                stroke="#ffffff15"
                                tick={{ fill: "#ffffff30", fontSize: 9 }}
                                axisLine={false}
                              />
                              <YAxis
                                domain={[0, 100]}
                                stroke="#ffffff15"
                                tick={{ fill: "#ffffff30", fontSize: 9 }}
                                axisLine={false}
                              />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: "#1f2937dd",
                                  border: "1px solid #3b82f640",
                                  borderRadius: "8px",
                                  fontSize: "11px",
                                  padding: "8px",
                                }}
                                labelStyle={{
                                  color: "#3b82f6",
                                  fontWeight: "bold",
                                }}
                                formatter={(value: any) => [
                                  `${Number(value).toFixed(1)}%`,
                                  "Moisture",
                                ]}
                              />
                              <ReferenceLine
                                y={getChartAverage(chartData?.moisture || [])}
                                stroke="#3b82f6"
                                strokeDasharray="5 5"
                                strokeWidth={1.5}
                                label={{
                                  value: "Average",
                                  fill: "#3b82f6aa",
                                  fontSize: 10,
                                  position: "insideTopLeft",
                                }}
                              />
                              <Area
                                type="monotone"
                                dataKey="value"
                                stroke="#3b82f6"
                                strokeWidth={2.5}
                                fill="url(#moistureGradient)"
                              />
                            </AreaChart>
                          </ResponsiveContainer>
                          <p className="text-2xl font-bold text-blue-400 mt-2 text-center">
                            {data!.farm_state.soil.moisture.toFixed(1)}%
                          </p>
                        </div>

                        <div className="bg-white/[0.02] border border-orange-500/20 rounded-2xl p-6">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                              <Thermometer className="w-4 h-4 text-orange-400" />
                              <p className="text-sm font-bold text-white/80">
                                Soil Temperature
                              </p>
                            </div>
                          </div>
                          <ResponsiveContainer width="100%" height={140}>
                            <AreaChart data={chartData?.temperature || []}>
                              <defs>
                                <linearGradient
                                  id="tempGradient2"
                                  x1="0"
                                  y1="0"
                                  x2="0"
                                  y2="1"
                                >
                                  <stop
                                    offset="5%"
                                    stopColor="#f97316"
                                    stopOpacity={0.6}
                                  />
                                  <stop
                                    offset="95%"
                                    stopColor="#f97316"
                                    stopOpacity={0.1}
                                  />
                                </linearGradient>
                              </defs>
                              <CartesianGrid
                                strokeDasharray="3 3"
                                stroke="#ffffff08"
                              />
                              <XAxis
                                dataKey="point"
                                stroke="#ffffff15"
                                tick={{ fill: "#ffffff30", fontSize: 9 }}
                                axisLine={false}
                              />
                              <YAxis
                                domain={["auto", "auto"]}
                                stroke="#ffffff15"
                                tick={{ fill: "#ffffff30", fontSize: 9 }}
                                axisLine={false}
                              />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: "#1f2937dd",
                                  border: "1px solid #f9731640",
                                  borderRadius: "8px",
                                  fontSize: "11px",
                                  padding: "8px",
                                }}
                                labelStyle={{
                                  color: "#f97316",
                                  fontWeight: "bold",
                                }}
                                formatter={(value: any) => [
                                  `${Number(value).toFixed(1)}°C`,
                                  "Temp",
                                ]}
                              />
                              <ReferenceLine
                                y={getChartAverage(
                                  chartData?.temperature || [],
                                )}
                                stroke="#f97316"
                                strokeDasharray="5 5"
                                strokeWidth={1.5}
                                label={{
                                  value: "Average",
                                  fill: "#f97316aa",
                                  fontSize: 10,
                                  position: "insideTopLeft",
                                }}
                              />
                              <Area
                                type="monotone"
                                dataKey="value"
                                stroke="#f97316"
                                strokeWidth={2.5}
                                fill="url(#tempGradient2)"
                              />
                            </AreaChart>
                          </ResponsiveContainer>
                          <p className="text-2xl font-bold text-orange-400 mt-2 text-center">
                            {data!.farm_state.soil.temperature.toFixed(1)}°C
                          </p>
                        </div>

                        <div className="bg-white/[0.02] border border-emerald-500/20 rounded-2xl p-6">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                              <Sprout className="w-4 h-4 text-emerald-400" />
                              <p className="text-sm font-bold text-white/80">
                                Fertility Score
                              </p>
                            </div>
                            <span
                              className={`text-xs px-2 py-1 rounded-full ${
                                data!.farm_state.fertilityScore > 0.7
                                  ? "bg-emerald-500/20 text-emerald-400"
                                  : data!.farm_state.fertilityScore > 0.5
                                    ? "bg-yellow-500/20 text-yellow-400"
                                    : "bg-rose-500/20 text-rose-400"
                              }`}
                            >
                              {data!.farm_state.fertilityScore > 0.7
                                ? "Optimal"
                                : data!.farm_state.fertilityScore > 0.5
                                  ? "Moderate"
                                  : "Low"}
                            </span>
                          </div>
                          <ResponsiveContainer width="100%" height={140}>
                            <AreaChart data={chartData?.nitrogen || []}>
                              <defs>
                                <linearGradient
                                  id="nitrogenGradient2"
                                  x1="0"
                                  y1="0"
                                  x2="0"
                                  y2="1"
                                >
                                  <stop
                                    offset="5%"
                                    stopColor="#10b981"
                                    stopOpacity={0.6}
                                  />
                                  <stop
                                    offset="95%"
                                    stopColor="#10b981"
                                    stopOpacity={0.1}
                                  />
                                </linearGradient>
                              </defs>
                              <CartesianGrid
                                strokeDasharray="3 3"
                                stroke="#ffffff08"
                              />
                              <XAxis
                                dataKey="point"
                                stroke="#ffffff15"
                                tick={{ fill: "#ffffff30", fontSize: 9 }}
                                axisLine={false}
                              />
                              <YAxis
                                domain={[0, 100]}
                                stroke="#ffffff15"
                                tick={{ fill: "#ffffff30", fontSize: 9 }}
                                axisLine={false}
                              />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: "#1f2937dd",
                                  border: "1px solid #10b98140",
                                  borderRadius: "8px",
                                  fontSize: "11px",
                                  padding: "8px",
                                }}
                                labelStyle={{
                                  color: "#10b981",
                                  fontWeight: "bold",
                                }}
                                formatter={(value: any) => [
                                  `${Number(value).toFixed(1)}%`,
                                  "Score",
                                ]}
                              />
                              <ReferenceLine
                                y={getChartAverage(chartData?.nitrogen || [])}
                                stroke="#10b981"
                                strokeDasharray="5 5"
                                strokeWidth={1.5}
                                label={{
                                  value: "Average",
                                  fill: "#10b981aa",
                                  fontSize: 10,
                                  position: "insideTopLeft",
                                }}
                              />
                              <Area
                                type="monotone"
                                dataKey="value"
                                stroke="#10b981"
                                strokeWidth={2.5}
                                fill="url(#nitrogenGradient2)"
                              />
                            </AreaChart>
                          </ResponsiveContainer>
                          <p className="text-2xl font-bold text-emerald-400 mt-2 text-center">
                            {(data!.farm_state.fertilityScore * 100).toFixed(1)}
                            %
                          </p>
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="climate" className="m-0 space-y-4">
                      {data?.weather ? (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-3">
                            <div className="w-12 h-12 bg-amber-500/10 rounded-full flex items-center justify-center text-amber-400">
                              <Sun className="w-6 h-6" />
                            </div>
                            <div>
                              <p className="text-[10px] text-white/30 uppercase tracking-widest font-bold">
                                Temperature
                              </p>
                              <p className="text-2xl font-light">
                                {data.weather.current.temp_c}°C
                              </p>
                            </div>
                          </div>
                          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-3">
                            <div className="w-12 h-12 bg-blue-500/10 rounded-full flex items-center justify-center text-blue-400">
                              <Wind className="w-6 h-6" />
                            </div>
                            <div>
                              <p className="text-[10px] text-white/30 uppercase tracking-widest font-bold">
                                Wind Speed
                              </p>
                              <p className="text-2xl font-light">
                                {data.weather.current.wind_kph} km/h
                              </p>
                            </div>
                          </div>
                          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-3">
                            <div className="w-12 h-12 bg-indigo-500/10 rounded-full flex items-center justify-center text-indigo-400">
                              <CloudRain className="w-6 h-6" />
                            </div>
                            <div>
                              <p className="text-[10px] text-white/30 uppercase tracking-widest font-bold">
                                Humidity
                              </p>
                              <p className="text-2xl font-light">
                                {data.weather.current.humidity}%
                              </p>
                            </div>
                          </div>
                          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-3">
                            <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-400">
                              <Cloudy className="w-6 h-6" />
                            </div>
                            <div>
                              <p className="text-[10px] text-white/30 uppercase tracking-widest font-bold">
                                Condition
                              </p>
                              <p className="text-lg font-light line-clamp-1">
                                {data.weather.current.condition.text}
                              </p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center py-12 gap-4">
                          <p className="text-sm text-white/40">
                            No weather data available
                          </p>
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="health" className="m-0 space-y-4">
                      {data!.anomalies && data!.anomalies.length > 0 ? (
                        <div>
                          <h4 className="text-xs font-bold text-rose-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4" /> Health Alerts
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {data!.anomalies.map((anomaly, i) => (
                              <div
                                key={i}
                                className="flex gap-3 p-4 bg-rose-500/5 rounded-xl border border-rose-500/10"
                              >
                                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                                <p className="text-rose-100/90 text-xs leading-relaxed">
                                  {anomaly}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center py-12 gap-4">
                          <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center">
                            <CheckCircle2 className="w-8 h-8 text-green-400" />
                          </div>
                          <div className="text-center">
                            <p className="text-lg font-light text-white/80">
                              All Systems Normal
                            </p>
                            <p className="text-sm text-white/40 mt-1">
                              No health alerts detected
                            </p>
                          </div>
                        </div>
                      )}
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
