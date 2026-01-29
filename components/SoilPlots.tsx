"use client";

import React, { useMemo, useState, useEffect } from "react";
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
import { motion } from "framer-motion";
import { Droplets, Thermometer, FlaskConical, Beaker, Activity, Zap, Clock } from "lucide-react";

interface SoilPlotsProps {
    property: {
        soilType: string;
        state: string;
        [key: string]: any;
    };
}

const PARAMETERS = [
    { id: "moisture", name: "Moisture Content", unit: "%", icon: Droplets, color: "#3b82f6" },
    { id: "ph", name: "Soil pH", unit: "", icon: Thermometer, color: "#10b981" },
    { id: "nitrogen", name: "Nitrogen (N)", unit: "mg/kg", icon: FlaskConical, color: "#f59e0b" },
    { id: "phosphorus", name: "Phosphorus (P)", unit: "mg/kg", icon: Beaker, color: "#8b5cf6" },
    { id: "potassium", name: "Potassium (K)", unit: "mg/kg", icon: Activity, color: "#ec4899" },
    { id: "temperature", name: "Soil Temp", unit: "°C", icon: Thermometer, color: "#f43f5e" },
];

export default function SoilPlots({ property }: SoilPlotsProps) {
    const [currentTime, setCurrentTime] = useState(new Date());
    const [calibrationTime, setCalibrationTime] = useState(new Date());

    // Continuous clock update (every second)
    useEffect(() => {
        const timer = setInterval(() => {
            const now = new Date();
            setCurrentTime(now);

            // Calibrate data once every 10 seconds for real-time stream
            if (now.getSeconds() % 10 === 0) {
                setCalibrationTime(new Date(now.getTime()));
            }
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    // Generate 10 data points with 6-minute intervals
    // Recalculates only when calibrationTime or soilType changes
    const data = useMemo(() => {
        const points = Array.from({ length: 10 }, (_, i) => i);

        const baselines: Record<string, any> = {
            "Clay": { moisture: 60, ph: 7.5, nitrogen: 180, phosphorus: 40, potassium: 350, temperature: 18 },
            "Sandy": { moisture: 20, ph: 6.5, nitrogen: 80, phosphorus: 20, potassium: 120, temperature: 24 },
            "Loamy": { moisture: 45, ph: 7.0, nitrogen: 150, phosphorus: 50, potassium: 250, temperature: 21 },
            "Silt": { moisture: 50, ph: 7.2, nitrogen: 140, phosphorus: 45, potassium: 280, temperature: 19 },
            "default": { moisture: 40, ph: 7.0, nitrogen: 120, phosphorus: 30, potassium: 200, temperature: 20 },
        };

        const base = baselines[property.soilType] || baselines.default;

        // Base time for calculations (rounded down to nearest minute)
        const baseTime = new Date(calibrationTime);
        baseTime.setSeconds(0);
        baseTime.setMilliseconds(0);

        return points.map((p) => {
            // Points are 0 to 9, where 9 is "now" and 0 is 54 mins ago
            const snapIndex = p + 1;
            const minutesOffset = (p - 9) * 6;
            const pointTime = new Date(baseTime.getTime() + minutesOffset * 60000);

            // Variation based on time and tick to make it move
            const timeVal = pointTime.getTime() / 1000 / 60; // total minutes
            const cycle = Math.sin(timeVal / 60); // 1-hour cycle
            const noise = (Math.random() - 0.5) * 5; // Slightly more noise for 5s feel

            return {
                snapId: `SNAP ${snapIndex}`,
                timestamp: pointTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
                moisture: parseFloat(Math.max(5, Math.min(95, base.moisture + (cycle * 5) + noise)).toFixed(1)),
                ph: parseFloat(Math.max(4, Math.min(10, base.ph + (cycle * 0.1) + (noise * 0.1))).toFixed(2)),
                nitrogen: parseFloat(Math.max(20, base.nitrogen + (cycle * 10) + (noise * 3)).toFixed(1)),
                phosphorus: parseFloat(Math.max(5, base.phosphorus + (cycle * 2) + noise).toFixed(1)),
                potassium: parseFloat(Math.max(50, base.potassium + (cycle * 15) + (noise * 8)).toFixed(1)),
                temperature: parseFloat((base.temperature + (cycle * 2) + (noise * 0.5)).toFixed(1)),
            };
        });
    }, [property.soilType, calibrationTime]);

    const averages = useMemo(() => {
        const keys = ["moisture", "ph", "nitrogen", "phosphorus", "potassium", "temperature"];
        const avgs: Record<string, number> = {};
        keys.forEach(key => {
            const sum = data.reduce((acc, curr) => acc + (curr[key as keyof typeof curr] as number), 0);
            avgs[key] = sum / data.length;
        });
        return avgs;
    }, [data]);

    return (
        <div className="space-y-8 animate-in fade-in duration-700 font-mono">
            {/* High-Resolution Live Header */}
            <div className="bg-white/5 border border-white/20 rounded-3xl p-6 backdrop-blur-2xl relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-r from-green-500/10 to-transparent" />
                <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex items-center gap-5">
                        <div className="w-14 h-14 rounded-2xl bg-green-500/20 flex items-center justify-center animate-pulse border border-green-500/30">
                            <Zap className="w-7 h-7 text-green-400" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <Clock className="w-3 h-3 text-green-400" />
                                <h3 className="text-[10px] font-bold text-white uppercase tracking-[0.3em]">Real-Time Stream</h3>
                            </div>
                            <div className="flex items-center gap-4">
                                <p className="text-3xl font-bold text-white tracking-tighter tabular-nums">
                                    {currentTime.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                </p>
                                <span className="h-6 w-[2px] bg-white" />
                                <div>
                                    <p className="text-xs font-bold text-white uppercase">{currentTime.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</p>
                                    
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Grid Layout: 3 plots in a row */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {PARAMETERS.map((param, index) => {
                    const avg = averages[param.id];
                    const currentValue = data[data.length - 1][param.id as keyof typeof data[0]] as number;

                    return (
                        <motion.div
                            key={param.id}
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            transition={{ delay: index * 0.1, duration: 0.5 }}
                            className="bg-[#0a0a0a] border border-white/20 rounded-[2rem] p-6 relative overflow-hidden group hover:border-green-500/50 transition-all duration-300 flex flex-col"
                        >
                            <div
                                className="absolute -top-24 -right-24 w-48 h-48 rounded-full blur-[80px] opacity-10 transition-opacity group-hover:opacity-20"
                                style={{ backgroundColor: param.color }}
                            />

                            <div className="flex items-center justify-between mb-6 relative z-10">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/20 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                                        <param.icon className="w-5 h-5" style={{ color: param.color }} />
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-bold text-white group-hover:text-green-400 transition-colors uppercase">{param.name}</h3>
                                        <p className="text-[9px] text-white uppercase tracking-widest font-bold">Node-X{index + 1}</p>
                                    </div>
                                </div>
                                <div className="text-right text-white">
                                    <div className="flex items-baseline gap-1 justify-end">
                                        <span className="text-2xl font-bold tracking-tighter">
                                            {currentValue}
                                        </span>
                                        <span className="text-[10px] font-bold uppercase">{param.unit}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="h-[180px] w-full relative z-10">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={data} margin={{ top: 20, right: 10, left: -30, bottom: 0 }}>
                                        <defs>
                                            <linearGradient id={`gradient-${param.id}`} x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor={param.color} stopOpacity={0.6} />
                                                <stop offset="95%" stopColor={param.color} stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            vertical={false}
                                            stroke="rgba(255,255,255,0.15)"
                                        />
                                        <XAxis
                                            dataKey="snapId"
                                            tick={(props) => {
                                                const { x, y, payload } = props;
                                                const showLabels = ['SNAP 1', 'SNAP 5', 'SNAP 10'];
                                                if (!showLabels.includes(payload.value)) return null;
                                                return (
                                                    <text x={x} y={y + 10} fill="#ffffff" fontSize={8} fontWeight={700} fontFamily="monospace" textAnchor="middle">
                                                        {payload.value}
                                                    </text>
                                                );
                                            }}
                                            axisLine={false}
                                            tickLine={false}
                                            interval={0}
                                            padding={{ left: 10, right: 10 }}
                                        />
                                        <YAxis hide domain={['dataMin - 5', 'dataMax + 5']} />
                                        <Tooltip
                                            cursor={{ stroke: '#ffffff', strokeWidth: 1.5 }}
                                            contentStyle={{
                                                backgroundColor: '#000000',
                                                border: '1.5px solid #ffffff',
                                                borderRadius: '12px',
                                                fontSize: '11px',
                                                fontFamily: 'monospace',
                                                padding: '10px',
                                                color: '#ffffff',
                                                boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
                                            }}
                                            itemStyle={{ color: param.color, fontWeight: 'bold' }}
                                            labelStyle={{ color: '#ffffff', marginBottom: '6px', textTransform: 'uppercase', fontWeight: 'bold' }}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey={param.id}
                                            stroke={param.color}
                                            strokeWidth={3}
                                            fillOpacity={1}
                                            fill={`url(#gradient-${param.id})`}
                                            animationDuration={1500}
                                            dot={{ r: 3, fill: param.color, strokeWidth: 1.5, stroke: '#ffffff', fillOpacity: 1 }}
                                            activeDot={{ r: 5, fill: '#fff', stroke: param.color, strokeWidth: 2 }}
                                        />
                                        <ReferenceLine
                                            y={avg}
                                            stroke="#ffffff"
                                            strokeDasharray="3 3"
                                            strokeWidth={1.5}
                                            label={{
                                                value: `AVG: ${avg.toFixed(1)}`,
                                                position: 'top',
                                                fill: '#ffffff',
                                                fontSize: 10,
                                                fontWeight: 900,
                                                fontFamily: 'monospace',
                                                textAnchor: 'start',
                                                dx: 10
                                            }}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>

                            <div className="mt-4 pt-4 border-t border-white/15 flex items-center justify-between text-[9px] font-bold text-white uppercase tracking-[0.2em]">
                                <div className="flex items-center gap-4">
                                    <span>MIN: {Math.min(...data.map(d => d[param.id as keyof typeof d] as number)).toFixed(1)}</span>
                                    <span className="w-[1px] h-3 bg-white/20" />
                                    <span>MAX: {Math.max(...data.map(d => d[param.id as keyof typeof d] as number)).toFixed(1)}</span>
                                </div>
                                <div className="flex items-center gap-1.5 text-green-400">
                                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                                    LIVE
                                </div>
                            </div>
                        </motion.div>
                    );
                })}
            </div>
        </div>
    );
}
