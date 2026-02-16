import { NextResponse } from "next/server";
import OpenAI from "openai";

export async function POST(req) {
    try {
        const apiKey = process.env.OPENAI_API_KEY?.trim();

        if (!apiKey) {
            return NextResponse.json(
                { error: "OpenAI API Key가 설정되지 않았습니다." },
                { status: 500 }
            );
        }

        const openai = new OpenAI({ apiKey });

        const { message, fileContent, fileName, fileType, chatHistory } = await req.json();

        if (!message) {
            return NextResponse.json(
                { error: "메시지가 필요합니다." },
                { status: 400 }
            );
        }

        // 시스템 프롬프트
        const systemMessage = {
            role: "system",
            content: `당신은 학생의 수행평가를 돕는 친절한 AI 조교입니다.
사용자가 업로드한 파일을 기반으로 질문에 답변하고, 관련 내용을 설명해주세요.
답변은 한국어로 작성하고, 필요하다면 수식을 LaTeX로 표현하세요.

아래는 사용자가 업로드한 파일(${fileName})의 내용입니다:
---
${fileContent || "(파일 내용 없음)"}
---

위 파일 내용을 참고하여 사용자의 질문에 답변해주세요. 파일 내용에 기반한 정확한 답변을 제공하되, 학생이 이해하기 쉽게 설명해주세요.`
        };

        // 대화 기록 구성
        const messages = [systemMessage];

        // 이전 대화 기록 추가 (최근 20개)
        if (chatHistory && Array.isArray(chatHistory)) {
            const recentHistory = chatHistory.slice(-20);
            for (const msg of recentHistory) {
                messages.push({
                    role: msg.role === "assistant" ? "assistant" : "user",
                    content: msg.content,
                });
            }
        }

        // 현재 사용자 메시지 추가
        messages.push({
            role: "user",
            content: message,
        });

        const response = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages,
        });

        const responseText = response.choices[0].message.content;

        return NextResponse.json({ response: responseText });
    } catch (error) {
        console.error("Assist Chat Error:", error);
        return NextResponse.json(
            { error: error.message || "채팅 중 오류가 발생했습니다." },
            { status: error.status || 500 }
        );
    }
}
