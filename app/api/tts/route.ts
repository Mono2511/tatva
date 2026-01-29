import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { NextResponse } from "next/server";

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;

if (!ELEVENLABS_API_KEY) {
    console.warn("ELEVENLABS_API_KEY is not defined in environment variables");
}

const client = new ElevenLabsClient({
    apiKey: ELEVENLABS_API_KEY,
});

export async function POST(req: Request) {
    try {
        const { text } = await req.json();

        if (!text) {
            return NextResponse.json({ error: "Text is required" }, { status: 400 });
        }

        const audioStream = await client.textToSpeech.convert("3AMU7jXQuQa3oRvRqUmb", {
            text,
            modelId: "eleven_multilingual_v2",
            outputFormat: "mp3_44100_128",
        });

        return new Response(audioStream as any, {
            headers: {
                "Content-Type": "audio/mpeg",
                "Transfer-Encoding": "chunked",
            },
        });
    } catch (error: any) {
        console.error("ElevenLabs API Error:", error);
        return NextResponse.json(
            { error: error.message || "Failed to convert text to speech" },
            { status: 500 }
        );
    }
}
