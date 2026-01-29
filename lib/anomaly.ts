export function detectAnomalies(
    predictedYield: number,
    baselineYield: number,
    mcP10: number,
    mcP90: number
): string[] {

    const issues: string[] = []

    if (predictedYield < mcP10 * 0.8) {
        issues.push("Predicted yield far below plausible lower bound")
    }

    if (predictedYield > mcP90 * 1.2) {
        issues.push("Predicted yield exceeds plausible upper bound")
    }

    if (predictedYield > baselineYield * 1.3) {
        issues.push("Predicted yield unrealistically exceeds baseline")
    }

    if (predictedYield < baselineYield * 0.4) {
        issues.push("Predicted yield unrealistically low")
    }

    return issues
}
