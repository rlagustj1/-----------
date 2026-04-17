import { NextResponse } from "next/server";
import OpenAI from "@/lib/difyClient";

export async function POST(req) {
  try {
    const { prompt, model } = await req.json();
    const apiKey = process.env.OPENAI_API_KEY?.trim();

    if (!apiKey || apiKey === "your_openai_api_key_here") {
      return NextResponse.json(
        {
          error:
            "OpenAI API Key가 설정되지 않았거나 올바르지 않습니다. .env.local 파일을 확인해주세요.",
        },
        { status: 500 },
      );
    }

    const openai = new OpenAI({
      apiKey: apiKey,
      baseURL: process.env.OPENAI_BASE_URL || "https://api.openai.com/v1",
    });

    const response = await openai.chat.completions.create({
      model: model || process.env.AI_MODEL || "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "당신은 보고서 작성을 돕는 유능한 AI 조수입니다. 반드시 한국어로 응답하세요.",
        },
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
        { status: 401 },
      );
    }
    return NextResponse.json(
      { error: error.message || "Internal Server Error" },
      { status: 500 },
    );
  }
}
