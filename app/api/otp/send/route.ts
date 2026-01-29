import { NextResponse } from "next/server";
import * as SibApiV3Sdk from "@sendinblue/client";

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { email, otp } = body;

        if (!email || !otp) {
            return NextResponse.json({ error: "Email and OTP are required" }, { status: 400 });
        }

        if (!process.env.BREVO_API_KEY || !process.env.NEXT_PUBLIC_SENDER_EMAIL) {
            return NextResponse.json(
                { error: "Configuration Error: Missing API Keys" },
                { status: 500 }
            );
        }

        const brevo = new SibApiV3Sdk.TransactionalEmailsApi();
        brevo.setApiKey(SibApiV3Sdk.TransactionalEmailsApiApiKeys.apiKey, process.env.BREVO_API_KEY);

        // Tatva Themed HTML Email
        const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: 'Arial', sans-serif; background-color: #000000; color: #ffffff; padding: 20px; }
                    .container { max-width: 600px; margin: 0 auto; background-color: #111111; border: 1px solid #333333; border-radius: 16px; overflow: hidden; }
                    .header { background-color: #000000; padding: 30px; text-align: center; border-bottom: 1px solid #222222; }
                    .logo { color: #22c55e; font-size: 24px; font-weight: bold; letter-spacing: 2px; text-transform: uppercase; }
                    .content { padding: 40px; text-align: center; }
                    .title { font-size: 20px; margin-bottom: 20px; color: #ffffff; }
                    .otp-box { background-color: #22c55e; color: #000000; font-size: 32px; font-weight: bold; letter-spacing: 5px; padding: 20px; border-radius: 12px; display: inline-block; margin: 20px 0; }
                    .text { color: #888888; font-size: 14px; line-height: 1.5; margin-bottom: 30px; }
                    .footer { background-color: #050505; padding: 20px; text-align: center; font-size: 12px; color: #444444; border-top: 1px solid #222222; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <div class="logo">TATVA</div>
                    </div>
                    <div class="content">
                        <div class="title">Verify your Email Address</div>
                        <p class="text">Use the code below to complete your verification process. This code is valid for 10 minutes.</p>
                        
                        <div class="otp-box">${otp}</div>
                        
                        <p class="text">If you didn't request this, you can safely ignore this email.</p>
                    </div>
                    <div class="footer">
                        &copy; ${new Date().getFullYear()} Tatva Agriculture Ecosystem. All rights reserved.
                    </div>
                </div>
            </body>
            </html>
        `;

        const sendSmtpEmail = {
            to: [{ email: email }],
            sender: { email: process.env.NEXT_PUBLIC_SENDER_EMAIL, name: "Tatva Security" },
            subject: `${otp} is your verification code`,
            htmlContent: htmlContent,
        };

        await brevo.sendTransacEmail(sendSmtpEmail);

        return NextResponse.json({ success: true });
    } catch (err: any) {
        console.error("OTP Email Error:", err);
        return NextResponse.json({ error: err.message || "Internal Server Error" }, { status: 500 });
    }
}
