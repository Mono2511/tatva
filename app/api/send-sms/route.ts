import { NextRequest, NextResponse } from 'next/server';
import twilio from 'twilio';

const accountSid = 'AC2615e09439e9ab483de5e0e52175c830';
const authToken = '9b5e1a142179f353fd82c10b8b31fd83';
const messagingServiceSid = 'MG394ca3892d56bb6a4388b67c1130ff57';

const client = twilio(accountSid, authToken);

// Hard-coded SOS message template
const BASE_MESSAGE_START = "Please check your field which is registered to our website the Tatva Drone based monitoring system. We detected";
const BASE_MESSAGE_END = "in your field. Check it now";

interface RequestBody {
    dangerType?: string;
}

export async function POST(request: NextRequest) {
    try {
        const { dangerType }: RequestBody = await request.json();
        const type = dangerType || "Probable Danger"; // Default fallback
        const dynamicBody = `${BASE_MESSAGE_START} ${type} ${BASE_MESSAGE_END}`;

        console.log('Sending SMS with body:', dynamicBody); // Log the body for debugging

        try {
            const message = await client.messages.create({
                body: dynamicBody,
                from: messagingServiceSid,
                to: '+918617793349'
            });

            console.log(message.sid);

            return NextResponse.json(
                { success: true, messageSid: message.sid },
                { status: 200 }
            );
        } catch (twilioError: any) {
            console.error('Twilio API Error:', twilioError);
            return NextResponse.json(
                {
                    error: twilioError.message || 'Twilio send failed',
                    code: twilioError.code,
                    moreInfo: twilioError.moreInfo
                },
                { status: twilioError.status || 500 }
            );
        }
    } catch (error: any) {
        console.error('Server Error:', error);
        return NextResponse.json(
            { error: 'Internal Server Error' },
            { status: 500 }
        );
    }
}