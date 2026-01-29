import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function POST(req: NextRequest) {
    try {
        const { crop, userId } = await req.json();

        if (!userId) {
            return NextResponse.json({ error: "Unauthorized: User ID required" }, { status: 401 });
        }

        if (!crop) {
            return NextResponse.json({ error: "No crop provided" }, { status: 400 });
        }

        const model = genAI.getGenerativeModel({
            model: "gemini-2.5-flash",
            generationConfig: {
                responseMimeType: "application/json",
            }
        });

        const prompt = `
            Find exactly 5-8 major production areas/regions for the crop "${crop}" in India.
            For each area, provide:
            - Latitude and Longitude (approximate center coordinates)
            - City/District name
            - State name

            Return the data STRICTLY as a JSON array of objects with this structure:
            [
              {
                "lat": number,
                "lng": number,
                "city": "string",
                "state": "string"
              }
            ]

            Ensure all locations are within the borders of India.
        `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        // Basic sanitization to ensure it's a valid JSON array
        const cleanedText = text.trim();
        const locations = JSON.parse(cleanedText);

        return NextResponse.json(locations);
    } catch (error: any) {
        console.error("Map AI Error:", error);
        return NextResponse.json({ error: "Failed to fetch production map: " + error.message }, { status: 500 });
    }
}
