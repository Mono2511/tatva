// lib/calculations.ts
export function computePlantPopulation(
    areaM2: number,
    rowSpacing: number,
    plantSpacing: number
) {
    const density = 1 / (rowSpacing * plantSpacing)
    return Math.round(density * areaM2)
}

export function computeDamage(
    totalPlants: number
) {
    const damagePercent = Number((Math.random() * 20).toFixed(2)) // max 20%
    const lostPlants = Math.round(totalPlants * (damagePercent / 100))
    return { damagePercent, lostPlants }
}

export function estimatedYield(totalPlants: number) {
    return Number((totalPlants * 0.014).toFixed(3))
}
