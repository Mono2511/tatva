export function calibrateConfidence(
    mcMean: number,
    mcP10: number,
    mcP90: number,
    llmYield: number,
    pestRisk: number
): "low" | "medium" | "high" {

    const spread = (mcP90 - mcP10) / mcMean
    const llmDrift = Math.abs(llmYield - mcMean) / mcMean

    if (spread < 0.15 && llmDrift < 0.1 && pestRisk < 0.3) {
        return "high"
    }

    if (spread < 0.3 && llmDrift < 0.2) {
        return "medium"
    }

    return "low"
}
