import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const imageFile = formData.get("image") as File;
        const language = formData.get("language") as string || "en";

        if (!imageFile) {
            return NextResponse.json({ error: "No image provided" }, { status: 400 });
        }

        const bytes = await imageFile.arrayBuffer();
        const buffer = Buffer.from(bytes);

        const model = genAI.getGenerativeModel({
            model: "gemini-2.5-flash",
            generationConfig: {
                responseMimeType: "application/json",
            }
        });

        const languageNames = {
            'en': 'English',
            'hi': 'Hindi',
            'bn': 'Bengali',
            'gu': 'Gujarati'
        };
        const languageName = languageNames[language as keyof typeof languageNames] || 'English';

        const prompt = `
            Analyze this image of a crop, herb, or plant.
            IMPORTANT: Provide ALL text content in ${languageName} language.
            Return a JSON object with the following structure:
            {
                "name": "Common Name in ${languageName}",
                "scientificName": "Scientific Name (keep in Latin)",
                "overview": "Brief overview of the plant in ${languageName}",
                "harvesting": {
                    "steps": ["Step 1 in ${languageName}", "Step 2 in ${languageName}"],
                    "bestTime": "When to harvest in ${languageName}",
                    "method": "How to harvest in ${languageName}"
                },
                "yield": {
                    "regions": "Where it thrives in ${languageName}",
                    "expectations": "Typical yield details in ${languageName}"
                },
                "requirements": {
                    "hydration": "Watering needs in ${languageName}",
                    "weather": "Ideal climate (temp, sun, humidity) in ${languageName}",
                    "soil": "Preferred soil type and pH in ${languageName}"
                },
                "seasonal": {
                    "plantingSeason": "When to plant in ${languageName}",
                    "growthSeason": "When it grows fastest in ${languageName}",
                    "advantages": ["Advantage 1 in ${languageName}", "Advantage 2 in ${languageName}"]
                },
                "risks": {
                    "pests": ["Pest 1 in ${languageName}", "Pest 2 in ${languageName}"],
                    "weatherRisks": ["Risk 1 in ${languageName}", "Risk 2 in ${languageName}"],
                    "challenges": ["Challenge 1 in ${languageName}", "Challenge 2 in ${languageName}"]
                },
                "summary": "A full-fledged single paragraph plain text summary of the entire result in ${languageName}, suitable for reading out loud via text-to-speech. Do not use bullet points or special characters."
            }
        `;

        const result = await model.generateContent([
            prompt,
            {
                inlineData: {
                    data: buffer.toString("base64"),
                    mimeType: imageFile.type,
                },
            },
        ]);

        const response = await result.response;
        const text = response.text();

        return NextResponse.json(JSON.parse(text));
    } catch (error: any) {
        console.error("AI Analysis Error:", error);
        return NextResponse.json({ error: "Failed to analyze image: " + error.message }, { status: 500 });
    }
}
