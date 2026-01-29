const FIVE_MINUTES = 1 * 60 * 1000

function hash(seed: number) {
    let x = Math.sin(seed) * 10000
    return x - Math.floor(x)
}

function rand(seed: number, min: number, max: number) {
    return Number((min + hash(seed) * (max - min)).toFixed(2))
}

export function getTimeBucket() {
    return Math.floor(Date.now() / FIVE_MINUTES)
}

export function generateFarmState(bucket: number, lat?: number, lng?: number) {
    const locSeed = lat && lng ? Math.floor((lat + lng) * 1000) : 0
    const seed = bucket + locSeed

    return {
        soil: {
            moisture: rand(seed + 1, 20, 70),
            temperature: rand(seed + 2, 18, 35),
            ec: rand(seed + 3, 200, 1600),
            ph: rand(seed + 4, 5.2, 7.8),
            n: rand(seed + 5, 10, 100),
            p: rand(seed + 6, 5, 60),
            k: rand(seed + 7, 60, 240)
        },
        fertilityScore: rand(seed + 8, 0.35, 0.95),
        pestRiskScore: rand(seed + 9, 0.0, 0.6),
        bucket,
        location: lat && lng ? { lat, lng } : null
    }
}
