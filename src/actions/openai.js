"use server";

import OpenAI from "@/lib/difyClient";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY?.trim(),
  baseURL: process.env.OPENAI_BASE_URL || "https://api.openai.com/v1",
});

export async function generateTextAction(
  prompt,
  model = process.env.AI_MODEL || "gpt-4o-mini",
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      throw new Error("Unauthorized: 로그인이 필요합니다.");
    }

    const response = await openai.chat.completions.create({
      model: model,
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

    return { response: response.choices[0].message.content };
  } catch (error) {
    console.error("OpenAI Action Error:", error);
    return { error: error.message || "Internal Server Error" };
  }
}
