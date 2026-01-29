import { jsPDF } from "jspdf";

interface YieldData {
    time_bucket: string;
    farm_state: {
        fertilityScore: number;
        pestRiskScore: number;
        soil: {
            moisture: number;
            temperature: number;
        };
        location?: {
            lat: number;
            lng: number;
        } | null;
    };
    baseline_yield_kg: number;
    monte_carlo: {
        mean: number;
        p10: number;
        p50: number;
        p90: number;
    };
    llm_prediction: number;
    confidence: number;
    anomalies: string[];
    suggestions?: {
        is_suitable: boolean;
        suitability_reason: string;
        suggested_fertilizers: string[];
        suggested_insecticides: string[];
        suggested_practices: string[];
        suggested_seeds: string[];
    };
    weather?: {
        current: {
            temp_c: number;
            condition: {
                text: string;
                icon: string;
            };
            wind_kph: number;
            humidity: number;
            cloud: number;
            feelslike_c: number;
            vis_km: number;
            uv: number;
        };
        location: {
            name: string;
            region: string;
        };
    } | null;
}

interface PlotInfo {
    name: string;
    area: string;
    soilType: string;
    cropType: string;
}

export function generateYieldAnalysisPDF(data: YieldData, plotInfo: PlotInfo) {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    let yPosition = margin;

    // Helper function to add new page if needed
    const checkPageBreak = (spaceNeeded: number) => {
        if (yPosition + spaceNeeded > pageHeight - margin) {
            doc.addPage();
            yPosition = margin;
            return true;
        }
        return false;
    };

    // Helper function to add section header
    const addSectionHeader = (title: string, color: [number, number, number]) => {
        checkPageBreak(15);
        doc.setFillColor(...color);
        doc.rect(margin, yPosition, pageWidth - 2 * margin, 10, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text(title, margin + 5, yPosition + 7);
        yPosition += 15;
        doc.setTextColor(0, 0, 0);
    };

    // Helper function to add key-value pair
    const addKeyValue = (key: string, value: string, bold = false) => {
        checkPageBreak(8);
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.text(key + ":", margin + 5, yPosition);
        doc.setFont("helvetica", bold ? "bold" : "normal");
        const keyWidth = doc.getTextWidth(key + ": ");
        doc.text(value, margin + 5 + keyWidth, yPosition);
        yPosition += 7;
    };

    // Helper function to add bullet list
    const addBulletList = (items: string[]) => {
        items.forEach((item) => {
            checkPageBreak(8);
            doc.setFontSize(9);
            doc.setFont("helvetica", "normal");
            doc.text("•", margin + 5, yPosition);
            const lines = doc.splitTextToSize(item, pageWidth - 2 * margin - 15);
            doc.text(lines, margin + 10, yPosition);
            yPosition += lines.length * 5 + 2;
        });
    };

    // ===== HEADER =====
    doc.setFillColor(16, 185, 129); // Emerald color
    doc.rect(0, 0, pageWidth, 35, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont("helvetica", "bold");
    doc.text("TATVA - Yield Analysis Report", pageWidth / 2, 15, { align: "center" });

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("Smart Agriculture Analytics", pageWidth / 2, 23, { align: "center" });
    doc.text(new Date().toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric"
    }), pageWidth / 2, 30, { align: "center" });

    yPosition = 45;
    doc.setTextColor(0, 0, 0);

    // ===== PLOT INFORMATION =====
    addSectionHeader("Plot Information", [59, 130, 246]); // Blue
    addKeyValue("Plot Name", plotInfo.name);
    addKeyValue("Total Area", `${plotInfo.area} acres`);
    addKeyValue("Soil Type", plotInfo.soilType);
    addKeyValue("Crop Type", plotInfo.cropType.charAt(0).toUpperCase() + plotInfo.cropType.slice(1));
    yPosition += 5;

    // ===== YIELD PREDICTION =====
    addSectionHeader("Yield Prediction", [16, 185, 129]); // Green
    addKeyValue("Baseline Yield", `${data.baseline_yield_kg.toLocaleString()} kg`, true);
    addKeyValue("AI Smart Prediction", `${(data.llm_prediction || 0).toLocaleString()} kg`, true);
    addKeyValue("Confidence Level", `${(data.confidence * 100).toFixed(1)}%`);

    doc.setFontSize(9);
    doc.setFont("helvetica", "italic");
    doc.text("(Baseline based on regional averages)", margin + 5, yPosition);
    yPosition += 10;

    // ===== MONTE CARLO ANALYSIS =====
    if (data.monte_carlo) {
        checkPageBreak(25);
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.text("Statistical Analysis:", margin + 5, yPosition);
        yPosition += 7;

        doc.setFont("helvetica", "normal");
        addKeyValue("Mean Yield", `${data.monte_carlo.mean.toLocaleString()} kg`);
        addKeyValue("P10 (Pessimistic)", `${data.monte_carlo.p10.toLocaleString()} kg`);
        addKeyValue("P50 (Median)", `${data.monte_carlo.p50.toLocaleString()} kg`);
        addKeyValue("P90 (Optimistic)", `${data.monte_carlo.p90.toLocaleString()} kg`);
        yPosition += 5;
    }

    // ===== GROWING CONDITIONS =====
    addSectionHeader("Growing Conditions", [59, 130, 246]); // Blue
    addKeyValue("Soil Moisture", `${data.farm_state.soil.moisture.toFixed(1)}%`);
    addKeyValue("Soil Temperature", `${data.farm_state.soil.temperature.toFixed(1)}°C`);
    addKeyValue("Fertility Score", `${(data.farm_state.fertilityScore * 100).toFixed(1)}%`);
    yPosition += 5;

    // ===== CLIMATE DATA =====
    if (data.weather) {
        addSectionHeader("Climate Conditions", [251, 146, 60]); // Amber
        addKeyValue("Temperature", `${data.weather.current.temp_c}°C`);
        addKeyValue("Humidity", `${data.weather.current.humidity}%`);
        addKeyValue("Wind Speed", `${data.weather.current.wind_kph} km/h`);
        addKeyValue("Weather Condition", data.weather.current.condition.text);
        if (data.weather.location) {
            addKeyValue("Location", `${data.weather.location.name}, ${data.weather.location.region}`);
        }
        yPosition += 5;
    }

    // ===== SUGGESTIONS =====
    if (data.suggestions) {
        addSectionHeader("Agricultural Recommendations", [168, 85, 247]); // Purple

        if (!data.suggestions.is_suitable) {
            checkPageBreak(15);
            doc.setFillColor(239, 68, 68, 20);
            doc.rect(margin, yPosition, pageWidth - 2 * margin, 12, "F");
            doc.setTextColor(220, 38, 38);
            doc.setFontSize(10);
            doc.setFont("helvetica", "bold");
            doc.text("⚠ Not Recommended", margin + 5, yPosition + 5);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(9);
            const reasonLines = doc.splitTextToSize(
                data.suggestions.suitability_reason,
                pageWidth - 2 * margin - 10
            );
            doc.text(reasonLines, margin + 5, yPosition + 10);
            yPosition += reasonLines.length * 4 + 15;
            doc.setTextColor(0, 0, 0);
        }

        if (data.suggestions.suggested_seeds && data.suggestions.suggested_seeds.length > 0) {
            checkPageBreak(10);
            doc.setFontSize(10);
            doc.setFont("helvetica", "bold");
            doc.text("Recommended Seeds:", margin + 5, yPosition);
            yPosition += 7;
            addBulletList(data.suggestions.suggested_seeds);
        }

        if (data.suggestions.suggested_practices && data.suggestions.suggested_practices.length > 0) {
            checkPageBreak(10);
            doc.setFontSize(10);
            doc.setFont("helvetica", "bold");
            doc.text("Best Practices:", margin + 5, yPosition);
            yPosition += 7;
            addBulletList(data.suggestions.suggested_practices);
        }

        if (data.suggestions.suggested_fertilizers && data.suggestions.suggested_fertilizers.length > 0) {
            checkPageBreak(10);
            doc.setFontSize(10);
            doc.setFont("helvetica", "bold");
            doc.text("Recommended Fertilizers:", margin + 5, yPosition);
            yPosition += 7;
            addBulletList(data.suggestions.suggested_fertilizers);
        }

        if (data.suggestions.suggested_insecticides && data.suggestions.suggested_insecticides.length > 0) {
            checkPageBreak(10);
            doc.setFontSize(10);
            doc.setFont("helvetica", "bold");
            doc.text("Pest Control:", margin + 5, yPosition);
            yPosition += 7;
            addBulletList(data.suggestions.suggested_insecticides);
        }
        yPosition += 5;
    }

    // ===== HEALTH ALERTS =====
    if (data.anomalies && data.anomalies.length > 0) {
        addSectionHeader("Health Alerts", [239, 68, 68]); // Red
        addBulletList(data.anomalies);
    } else {
        addSectionHeader("Health Status", [16, 185, 129]); // Green
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(16, 185, 129);
        doc.text("✓ All Systems Normal", margin + 5, yPosition);
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(9);
        doc.setFont("helvetica", "italic");
        yPosition += 7;
        doc.text("No health alerts detected for your crop.", margin + 5, yPosition);
        yPosition += 10;
    }

    // ===== FOOTER =====
    const footerY = pageHeight - 15;
    doc.setFontSize(8);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(128, 128, 128);
    doc.text(
        "This report is generated by TATVA Smart Agriculture Analytics platform.",
        pageWidth / 2,
        footerY,
        { align: "center" }
    );
    doc.text(
        `Generated on ${new Date().toLocaleString("en-US")}`,
        pageWidth / 2,
        footerY + 5,
        { align: "center" }
    );

    // Add page numbers
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(128, 128, 128);
        doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin, pageHeight - 10, {
            align: "right",
        });
    }

    return doc;
}
