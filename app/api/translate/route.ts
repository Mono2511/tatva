import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const { text, target } = await req.json();

        if (!text || !target) {
            return NextResponse.json(
                { error: 'Text and target language are required' },
                { status: 400 }
            );
        }

        const response = await fetch(
            `https://translation.googleapis.com/language/translate/v2?key=${process.env.GOOGLE_TRANSLATE_API_KEY}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    q: text,
                    target: target,
                    format: 'text',
                }),
            }
        );

        const data = await response.json();

        return NextResponse.json({
            translatedText: data.data.translations[0].translatedText,
        });
    } catch (error) {
        return NextResponse.json(
            { error: 'Translation failed' },
            { status: 500 }
        );
    }
}
