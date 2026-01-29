export const runtime = "edge"

import { NextResponse } from "next/server"
import { getTimeBucket, generateFarmState } from "@/lib/edgeTicker"
import { runMonteCarlo } from "@/lib/monteCarlo"
import { runGeminiDecision } from "@/lib/gemini"
import { calibrateConfidence } from "@/lib/confidence"
import { detectAnomalies } from "@/lib/anomaly"
import { computePlantPopulation, estimatedYield } from "@/lib/calculations"

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url)
    const area = searchParams.get('area')
    const unit = searchParams.get('unit') || 'm2'
    const crop = searchParams.get('crop') || 'rice'
    const soil = searchParams.get('soil') || 'alluvial'
    const lat = searchParams.get('lat')
    const lng = searchParams.get('lng')
    const pestArea = searchParams.get('pestArea') ? parseFloat(searchParams.get('pestArea')!) : 0

    const bucket = getTimeBucket()

    let weatherData = null
    if (lat && lng) {
        try {
            const weatherRes = await fetch(
                `http://api.weatherapi.com/v1/current.json?key=${process.env.NEXT_PUBLIC_WEATHER_API_KEY}&q=${lat},${lng}&aqi=no`
            )
            if (weatherRes.ok) {
                weatherData = await weatherRes.json()
            }
        } catch (e) {
            console.error("Weather fetch failed:", e)
        }
    }

    const farmState = generateFarmState(
        bucket,
        lat ? parseFloat(lat) : undefined,
        lng ? parseFloat(lng) : undefined
    )

    // Enhance farmState with real weather data if available
    if (weatherData) {
        farmState.soil.temperature = weatherData.current.temp_c
        // We can also use humidity as a proxy or additional data point
    }

    let farmAreaM2 = area ? parseFloat(area) : 10000

    // Indian Unit Conversion
    if (unit === 'acres') farmAreaM2 *= 4046.86
    if (unit === 'katha') farmAreaM2 *= 66.89
    if (unit === 'chhotak') farmAreaM2 *= 4.18

    const rowSpacing = 0.2
    const plantSpacing = 0.15

    // Crop-specific monthly yield factors (kg per plant per month for Indian agriculture)
    const cropYieldFactors: Record<string, number> = {
        rice: 0.15,        // Rice: ~150g per plant per month
        wheat: 0.12,       // Wheat: ~120g per plant per month
        cotton: 0.08,      // Cotton: ~80g per plant per month
        sugarcane: 0.5,    // Sugarcane: ~500g per plant per month
        maize: 0.18,       // Maize: ~180g per plant per month
        soybean: 0.10,     // Soybean: ~100g per plant per month
        potato: 0.25,      // Potato: ~250g per plant per month
        tomato: 0.30,      // Tomato: ~300g per plant per month
    }

    const cropFactor = cropYieldFactors[crop] || 0.15
    const monthlyYieldPerPlant = cropFactor

    const totalPlants = computePlantPopulation(
        farmAreaM2,
        rowSpacing,
        plantSpacing
    )

    // Calculate MONTHLY baseline yield
    const baselineYield = totalPlants * monthlyYieldPerPlant

    const mc = runMonteCarlo(
        baselineYield,
        farmState.fertilityScore,
        farmState.pestRiskScore,
        120
    )

    let llmResult
    try {
        // Pass weather data, crop type, and location to Gemini
        llmResult = await runGeminiDecision({
            cropType: crop,
            soilType: soil,
            baselineYield,
            fertility: farmState.fertilityScore,
            pestRisk: farmState.pestRiskScore,
            weather: weatherData?.current,
            location: weatherData?.location,
            pestAffectedArea: pestArea,
            totalArea: area ? parseFloat(area) : 0,
            monteCarlo: {
                mean: mc.mean,
                p10: mc.p10,
                p90: mc.p90
            }
        })
    } catch {
        llmResult = { predicted_yield_kg: mc.p50 }
    }

    const confidence = calibrateConfidence(
        mc.mean,
        mc.p10,
        mc.p90,
        llmResult.predicted_yield_kg,
        farmState.pestRiskScore
    )

    const anomalies = detectAnomalies(
        llmResult.predicted_yield_kg,
        baselineYield,
        mc.p10,
        mc.p90
    )

    return NextResponse.json({
        time_bucket: bucket,
        farm_state: farmState,
        baseline_yield_kg: baselineYield,
        monte_carlo: {
            mean: mc.mean,
            p10: mc.p10,
            p50: mc.p50,
            p90: mc.p90
        },
        llm_prediction: llmResult.predicted_yield_kg,
        confidence,
        anomalies,
        weather: weatherData,
        suggestions: llmResult
    })
}
