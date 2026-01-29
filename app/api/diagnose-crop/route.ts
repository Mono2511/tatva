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
            Analyze this image of a diseased, damaged, or decaying crop/plant.
            IMPORTANT: Provide ALL text content in ${languageName} language.
            Return a JSON object with the following structure:
            {
                "problem": {
                    "layman": "Simple description of the problem for a farmer in ${languageName}",
                    "scientific": "Scientific name or term for the disease/condition"
                },
                "cause": "Explanation of how this problem occurred in ${languageName}",
                "precautions": ["Precaution 1 in ${languageName}", "Precaution 2 in ${languageName}"],
                "treatments": {
                    "chemicalCompositions": ["Chemical 1", "Chemical 2"],
                    "note": "Recommendation to consult a crop specialist for exact quantities and application methods in ${languageName}"
                },
                "generalAdvice": "Additional helpful advice for the farmer in ${languageName}"
            }

            STRICT RULES:
            - Do NOT suggest any specific quantities or dosages (e.g., no "10ml per liter").
            - Always mention to consult a specialist for dosage.
            - Provide everything in ${languageName}.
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
        console.error("AI Diagnosis Error:", error);
        return NextResponse.json({ error: "Failed to diagnose crop: " + error.message }, { status: 500 });
    }
}
