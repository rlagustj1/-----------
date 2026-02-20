"use server";

import OpenAI from "openai";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY?.trim(),
});

export async function generateTextAction(prompt, model = "gpt-4o-mini") {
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
          content: "You are a helpful assistant for report writing.",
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
