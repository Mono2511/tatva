/**
 * Mathematical models for Micro Loans land valuation and interest rate prediction.
 */

interface ValuationParams {
    yieldKg: number;
    pricePerKg: number;
    costPerAcre: number;
    acres: number;
    discountRate: number; // e.g., 0.1 for 10%
    years: number;
    demographicFactor: number; // multiplier based on region/location (0.8 to 1.5)
}

/**
 * Land Valuation using Discounted Cash Flow (DCF) model.
 * V_land = sum_{i=1}^{n} ((Yield * Price - Cost) * DemographicFactor) / (1 + r)^i
 */
export function calculateLandValuation(params: ValuationParams): {
    totalValuation: number;
    annualProfit: number;
    formula: string;
} {
    const { yieldKg, pricePerKg, costPerAcre, acres, discountRate, years, demographicFactor } = params;

    const annualRevenue = yieldKg * pricePerKg;
    const totalCost = costPerAcre * acres;
    const annualProfit = (annualRevenue - totalCost) * demographicFactor;

    let totalValuation = 0;
    for (let i = 1; i <= years; i++) {
        totalValuation += annualProfit / Math.pow(1 + discountRate, i);
    }

    // Terminal value (simplified perpetual growth)
    const terminalValue = (annualProfit * 1.02) / (discountRate - 0.02);
    totalValuation += terminalValue / Math.pow(1 + discountRate, years);

    return {
        totalValuation: Math.max(0, totalValuation),
        annualProfit,
        formula: "V_land = Σ [(Y * P - C) * D] / (1 + r)^i + [Terminal Value]"
    };
}

interface InterestRateParams {
    baseRate: number; // e.g., 0.03
    riskFactors: number[]; // array of risk scores (0 to 1)
    loanAmount: number;
    landValue: number;
    creditScoreFactor: number; // (0 to 1)
}

/**
 * Predicts Interest Rate based on risk modeling.
 * I_rate = I_base + sigma * sum(R_factors) + omega * (A_loan / V_land) - delta * CreditScore
 */
export function predictInterestRate(params: InterestRateParams): {
    rate: number;
    formula: string;
} {
    const { baseRate, riskFactors, loanAmount, landValue, creditScoreFactor } = params;

    const sigma = 0.05; // Weight for general risk factors
    const omega = 0.04; // Weight for Loan-to-Value (LTV) ratio
    const delta = 0.02; // Weight for credit score improvement

    const totalRisk = riskFactors.reduce((acc, curr) => acc + curr, 0);
    const ltvRatio = loanAmount / landValue;

    let rate = baseRate + (sigma * totalRisk) + (omega * ltvRatio) - (delta * creditScoreFactor);

    // Clamp between 3% and 12%
    rate = Math.max(0.03, Math.min(0.12, rate));

    return {
        rate,
        formula: "I_rate = I_base + σ * ΣR_factors + ω * (A_loan / V_land) - δ * CreditScore"
    };
}
