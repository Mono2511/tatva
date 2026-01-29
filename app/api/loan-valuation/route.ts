import { NextRequest, NextResponse } from "next/server";
import { runLoanValuation, predictLoanInterestRate } from "@/lib/gemini";
import { calculateLandValuation, predictInterestRate } from "@/lib/loanCalculations";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { cropType, soilType, location, area, predictedYield, loanAmount } = body;

        // 1. Fetch valuation factors from Gemini
        const valuationFactors = await runLoanValuation({
            cropType,
            soilType,
            location,
            area,
            predictedYield
        });

        // 2. Perform Mathematical Calculation
        const valuation = calculateLandValuation({
            yieldKg: predictedYield,
            pricePerKg: valuationFactors.pricePerKg,
            costPerAcre: valuationFactors.costPerAcre,
            acres: area,
            discountRate: 0.1, // 10% discount rate
            years: 5, // 5 year projection
            demographicFactor: valuationFactors.demographicFactor
        });

        // 3. Predict Interest Rate with Gemini (Risk analysis)
        const riskAnalysis = await predictLoanInterestRate({
            landValue: valuation.totalValuation,
            loanAmount: loanAmount || 0,
            cropType,
            location
        });

        // 4. Calculate Final Interest Rate
        const interestPrediction = predictInterestRate({
            baseRate: 0.03, // 3% base
            riskFactors: riskAnalysis.riskFactors,
            loanAmount: loanAmount || (valuation.totalValuation * 0.1), // if not provided, assume 10% LTV
            landValue: valuation.totalValuation,
            creditScoreFactor: riskAnalysis.creditScoreFactor
        });

        return NextResponse.json({
            valuation,
            valuationFactors,
            interestPrediction,
            riskAnalysis
        });
    } catch (error) {
        console.error("Loan Valuation API Error:", error);
        return NextResponse.json({ error: "Failed to process loan valuation" }, { status: 500 });
    }
}
