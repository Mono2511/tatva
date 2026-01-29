import { GoogleGenerativeAI } from "@google/generative-ai"

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

export async function runGeminiDecision(payload: any) {
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" })

  const prompt = `
You are an expert agricultural decision engine specializing in Indian agriculture. You predict crop yields and provide agricultural recommendations based on mathematical calculations, statistical analysis, and probability models.

**Current Context:**
- Crop Type: ${payload.cropType || 'Not specified'}
- Soil Type: ${payload.soilType || 'Not specified'} (Indian Soil Classification)
- Location: ${payload.location?.name || 'Not specified'}, ${payload.location?.region || ''}
- Time Period: Monthly yield calculation
- Total Field Area: ${payload.totalArea || 0} acres
- Pest Affected Area: ${payload.pestAffectedArea || 0} acres (${payload.totalArea && payload.pestAffectedArea ? ((payload.pestAffectedArea / payload.totalArea) * 100).toFixed(1) : 0}% of total area)

**Live Weather Conditions:**
${payload.weather ? `
- Temperature: ${payload.weather.temp_c}°C (Feels like: ${payload.weather.feelslike_c}°C)
- Weather: ${payload.weather.condition?.text}
- Humidity: ${payload.weather.humidity}%
- Wind Speed: ${payload.weather.wind_kph} km/h
- Visibility: ${payload.weather.vis_km} km
- UV Index: ${payload.weather.uv}
- Cloud Cover: ${payload.weather.cloud}%
` : '- No real-time weather data available'}

**Farm State & Statistical Data:**
Base Yield Calculation: ${payload.baselineYield}
Fertility Score: ${payload.fertility}
Pest Risk: ${payload.pestRisk}
Monte Carlo Stats: ${JSON.stringify(payload.monteCarlo)}

**Analysis Requirements:**
1.  **Soil Compatibility**: Analyze the compatibility of **${payload.cropType}** with **${payload.soilType}** soil. If incompatible (e.g., Rice in Sandy Desert soil), set "is_suitable" to false and provide a strong warning.
2.  **Weather Impact**: Assess how current weather (Temp: ${payload.weather?.temp_c}°C, Humidity: ${payload.weather?.humidity}%) affects the specific crop stage.
3.  **Pest Damage Impact**: IMPORTANT - ${payload.pestAffectedArea || 0} acres out of ${payload.totalArea || 0} acres (${payload.totalArea && payload.pestAffectedArea ? ((payload.pestAffectedArea / payload.totalArea) * 100).toFixed(1) : 0}%) is affected by pests. Reduce the yield estimate proportionally to account for this loss. The pest-affected area will have significantly reduced or zero yield.
4.  **Monthly Yield**: Provide the **monthly** yield estimate in kg, AFTER accounting for the pest-affected area losses.
5.  **Recommendations**: Provide expert suggestions for:
    -   **Fertilizers**: Suggest specific nutrient compositions (e.g., NPK 10:26:26, Zinc Sulphate) or types (Bio-fertilizer).
    -   **Pest Management**: Suggest **chemical compositions** (e.g., "Imidacloprid 17.8% SL", "Chlorpyrifos 20% EC") or biological controls. DO NOT use brand names. PRIORITY: Since ${((payload.pestAffectedArea || 0) / (payload.totalArea || 1) * 100).toFixed(1)}% of the field is pest-affected, provide aggressive pest control recommendations.
    -   **Physical Practices**: Suggest 2-3 specific farming practices to improve yield (e.g., "Mulching to retain moisture", "Intercropping with pulses").
    -   **Seed Varieties**: High-yielding Indian varieties.

**Output Format (JSON only):**
{
  "predicted_yield_kg": number,
  "is_suitable": boolean,
  "suitability_reason": string,
  "suggested_fertilizers": string[],
  "suggested_insecticides": string[],
  "suggested_practices": string[], // Add this field
  "suggested_seeds": string[],
  "key_limitations": string[],
  "recommended_actions": [
    { "action": string, "priority": "high|medium|low", "reason": string }
  ],
  "confidence_level": "low|medium|high"
}
`

  try {
    const result = await model.generateContent(prompt)
    const text = result.response.text()
    // Clean potential markdown formatting
    const cleanedText = text.replace(/```json/g, '').replace(/```/g, '').trim()
    return JSON.parse(cleanedText)
  } catch (error) {
    console.error("Gemini AI Error:", error);
    // Fallback if AI fails
    return {
      predicted_yield_kg: payload.baselineYield,
      is_suitable: true,
      suitability_reason: "AI unavailable, assuming suitable.",
      suggested_fertilizers: ["N-P-K Standard"],
      suggested_insecticides: ["Neem Oil"],
      suggested_practices: ["Regular Weeding", "Proper Irrigation"],
      suggested_seeds: ["Verified Local Variety"],
      key_limitations: ["AI service temporarily unavailable", "Using statistical baseline"],
      recommended_actions: [{ action: "Monitor field manually", priority: "high", reason: "System offline" }],
      confidence_level: "low"
    }
  }
}
export async function runLoanValuation(payload: any) {
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" })

  const prompt = `
You are an expert agricultural economist specializing in land valuation in India. 
Given the following data:
- Crop: ${payload.cropType}
- Soil: ${payload.soilType}
- Location: ${payload.location || 'Unknown'}
- Plot Area: ${payload.area} acres
- Current Yield Estimate: ${payload.predictedYield} kg

Fetch and predict:
1. Current market price per kg for ${payload.cropType} in INR.
2. Estimated cultivation cost per acre for ${payload.cropType} in INR.
3. Demographic factor for land value in ${payload.location} (a multiplier between 0.8 and 1.5).
4. Major market attraction or local developmental project near ${payload.location} that could affect land value.

Return ONLY a JSON object:
{
  "pricePerKg": number,
  "costPerAcre": number,
  "demographicFactor": number,
  "marketAttraction": string,
  "reasoning": string
}
`

  try {
    const result = await model.generateContent(prompt)
    const text = result.response.text()
    const cleanedText = text.replace(/```json/g, '').replace(/```/g, '').trim()
    return JSON.parse(cleanedText)
  } catch (error) {
    console.error("Gemini Valuation Error:", error)
    return {
      pricePerKg: 20,
      costPerAcre: 15000,
      demographicFactor: 1.0,
      marketAttraction: "Local Farmers Hub",
      reasoning: "Fallback data used due to API error."
    }
  }
}

export async function predictLoanInterestRate(payload: any) {
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" })

  const prompt = `
Analyze the risk profile for a micro loan for a farmer:
- Land Value: INR ${payload.landValue}
- Loan Amount requested: INR ${payload.loanAmount}
- Crop Security: ${payload.cropType}
- Region: ${payload.location}

Provide 3 individual risk factors as scores (0 to 1, where 1 is high risk).
Return ONLY a JSON object:
{
  "riskFactors": [number, number, number],
  "creditScoreFactor": number, // 0 to 1 based on regional stability and crop success rate
  "predictionExplanation": string
}
`

  try {
    const result = await model.generateContent(prompt)
    const text = result.response.text()
    const cleanedText = text.replace(/```json/g, '').replace(/```/g, '').trim()
    return JSON.parse(cleanedText)
  } catch (error) {
    console.error("Gemini Interest Prediction Error:", error)
    return {
      riskFactors: [0.1, 0.2, 0.1],
      creditScoreFactor: 0.8,
      predictionExplanation: "Using baseline risk profile."
    }
  }
}
