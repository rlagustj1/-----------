import { NextResponse } from "next/server";
import OpenAI from "openai";

export async function POST(req) {
    try {
        const { prompt, model } = await req.json();
        const apiKey = process.env.OPENAI_API_KEY?.trim();

        if (!apiKey || apiKey === "your_openai_api_key_here") {
            return NextResponse.json(
                { error: "OpenAI API Key가 설정되지 않았거나 올바르지 않습니다. .env.local 파일을 확인해주세요." },
                { status: 500 }
            );
        }

        const openai = new OpenAI({
            apiKey: apiKey,
        });

        const response = await openai.chat.completions.create({
            model: model || "gpt-4o-mini",
            messages: [
                { role: "system", content: "You are a helpful assistant for report writing." },
                { role: "user", content: prompt },
            ],
            response_format: { type: "text" },
        });

        return NextResponse.json({
            response: response.choices[0].message.content,
        });
    } catch (error) {
        console.error("OpenAI API Error:", error);
        // OpenAI SDK 에러 상세 정보를 확인하기 위해 로그 출력
        if (error.status === 401) {
            return NextResponse.json(
                { error: "API Key가 유효하지 않습니다. (401 Unauthorized)" },
                { status: 401 }
            );
        }
        return NextResponse.json(
            { error: error.message || "Internal Server Error" },
            { status: 500 }
        );
    }
}
