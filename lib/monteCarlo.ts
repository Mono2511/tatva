export type MonteCarloResult = {
    mean: number
    p10: number
    p50: number
    p90: number
    samples: number[]
}

export function runMonteCarlo(
    baseYield: number,
    fertilityScore: number,
    pestRisk: number,
    iterations = 100
): MonteCarloResult {

    const results: number[] = []

    for (let i = 0; i < iterations; i++) {
        const fertilityFactor = 0.9 + fertilityScore * (0.15 + Math.random() * 0.1)
        const pestFactor = 1.0 - pestRisk * (0.2 + Math.random() * 0.15)
        const noise = 0.95 + Math.random() * 0.1

        const y = baseYield * fertilityFactor * pestFactor * noise
        results.push(Number(y.toFixed(3)))
    }

    results.sort((a, b) => a - b)

    const q = (p: number) =>
        results[Math.floor(p * results.length)]

    return {
        mean: Number(
            (results.reduce((a, b) => a + b, 0) / results.length).toFixed(3)
        ),
        p10: q(0.1),
        p50: q(0.5),
        p90: q(0.9),
        samples: results
    }
}
