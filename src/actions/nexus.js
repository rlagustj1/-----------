"use server";

import OpenAI from "@/lib/difyClient";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { NEXUS_PROTOTYPE_PROMPT } from "@/lib/prompts/nexus-prototype";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL || "https://api.openai.com/v1",
});

async function callOpenAI(
  messages,
  model = process.env.AI_MODEL_HEAVY || "gpt-4o",
  temperature = 0.7,
) {
  const response = await openai.chat.completions.create({
    model,
    messages,
    temperature,
    response_format: { type: "json_object" },
  });
  return response.choices[0].message.content;
}

function parseJSON(content) {
  try {
    const cleaned = content
      .replace(/```json\n?/g, "")
      .replace(/```\n?/g, "")
      .trim();
    return JSON.parse(cleaned);
  } catch (error) {
    console.error("JSON Parse Error:", error, content);
    throw new Error("AI 응답을 JSON으로 변환하는데 실패했습니다.");
  }
}

export async function askNexusPrototype(history, userMessage) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");

    const messages = [
      { role: "system", content: NEXUS_PROTOTYPE_PROMPT },
      ...history,
      { role: "user", content: userMessage },
    ];

    const content = await callOpenAI(messages);
    return { data: parseJSON(content) };
  } catch (e) {
    console.error("Nexus Prototype Error:", e);
    return { error: e.message };
  }
}
