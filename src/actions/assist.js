"use server";

import OpenAI from "openai";
import { createRequire } from "module";

const require = createRequire(import.meta.url);

// Polyfill for PDF parsing environment
if (typeof Promise.withResolvers === "undefined") {
    if (typeof window === "undefined") {
        global.Promise.withResolvers = function () {
            let resolve, reject;
            const promise = new Promise((res, rej) => {
                resolve = res;
                reject = rej;
            });
            return { promise, resolve, reject };
        };
    }
}

if (typeof DOMMatrix === "undefined") {
    global.DOMMatrix = class DOMMatrix {
        constructor(init) {
            this.a = 1; this.b = 0; this.c = 0; this.d = 1; this.e = 0; this.f = 0;
            if (init && init.length === 6) {
                [this.a, this.b, this.c, this.d, this.e, this.f] = init;
            }
        }
    };
}

global.AbortException = function AbortException(message) {
    if (!(this instanceof AbortException)) {
        return new AbortException(message);
    }
    const error = new Error(message);
    error.name = 'AbortException';
    Object.assign(this, error); // Copy properties
    this.message = message;
    this.stack = error.stack;
}
global.AbortException.prototype = Object.create(Error.prototype);
global.AbortException.prototype.constructor = global.AbortException;


const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

// --- Helper: Parse JSON carefully ---
function parseJSON(content) {
    try {
        const cleaned = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        return JSON.parse(cleaned);
    } catch (error) {
        console.error("JSON Parse Error:", error);
        // Return original string if parse fails, might be just text
        return content;
    }
}

// ---------------------------------------------------------
// 1. File Upload & Analysis Action
// ---------------------------------------------------------
export async function uploadAndAnalyzeFileAction(formData) {
    try {
        const file = formData.get("file");
        const mode = formData.get("mode"); // "summary" or undefined

        if (!file) {
            throw new Error("파일이 없습니다.");
        }

        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);
        const fileName = file.name;
        const fileType = file.type;

        const isImage = fileType.startsWith("image/");
        const isPdf = fileType === "application/pdf";

        let fileContent = "";

        if (isImage) {
            fileContent = buffer.toString("base64");
        } else if (isPdf) {
            try {
                const pdfParse = require("pdf-parse/lib/pdf-parse.js");
                const pdfData = await pdfParse(buffer);
                fileContent = pdfData.text;
            } catch (err) {
                throw new Error(`PDF 파일 분석 중 오류가 발생했습니다: ${err.message}`);
            }
        } else {
            fileContent = buffer.toString("utf-8");
        }

        // Prepare Prompt
        let systemPrompt = `당신은 학생의 수행평가를 돕는 친절한 AI 조교입니다. 
사용자가 업로드한 파일을 기반으로 질문에 답변하고, 관련 내용을 설명해주세요.
답변은 한국어로 작성하고, 필요하다면 수식을 LaTeX로 표현하세요.
파일 내용을 꼼꼼히 분석하여 학생이 이해할 수 있도록 설명해주세요.`;

        let userPrompt = "";
        let response_format_option = undefined;

        // --- MODE: SUMMARY (Structured Output) ---
        if (mode === "summary") {
            systemPrompt = `당신은 학술 논문 및 보고서 요약 전문가입니다.
사용자가 업로드한 PDF 문서의 내용을 심층적으로 분석하여 구조화된 요약본을 제공해야 합니다.
모든 내용은 한국어로 작성하고, 필요하다면 수식을 LaTeX 포맷($...$)으로 사용하세요.`;

            const summarySchema = {
                type: "object",
                properties: {
                    title: { type: "string", description: "논문의 제목" },
                    summary: { type: "string", description: "핵심 요약 (3줄 이내)" },
                    key_contents: {
                        type: "object",
                        properties: {
                            purpose: {
                                type: "object",
                                properties: {
                                    summary: { type: "string", description: "카드에 표시할 핵심 요약 (1~2문장)" },
                                    detail: { type: "string", description: "팝업에 표시할 상세 설명. 연구 배경과 필요성을 포함하여 구체적으로 서술" }
                                },
                                required: ["summary", "detail"],
                                additionalProperties: false
                            },
                            method: {
                                type: "object",
                                properties: {
                                    summary: { type: "string", description: "카드에 표시할 핵심 요약 (1~2문장)" },
                                    detail: { type: "string", description: "팝업에 표시할 상세 설명. 구체적인 연구 대상, 절차, 분석 방법 등을 포함" }
                                },
                                required: ["summary", "detail"],
                                additionalProperties: false
                            },
                            result: {
                                type: "object",
                                properties: {
                                    summary: { type: "string", description: "카드에 표시할 핵심 요약 (1~2문장)" },
                                    detail: { type: "string", description: "팝업에 표시할 상세 설명. 주요 수치와 통계적 유의성을 포함하여 구체적 서술" }
                                },
                                required: ["summary", "detail"],
                                additionalProperties: false
                            },
                            conclusion: {
                                type: "object",
                                properties: {
                                    summary: { type: "string", description: "카드에 표시할 핵심 요약 (1~2문장)" },
                                    detail: { type: "string", description: "팝업에 표시할 상세 설명. 연구의 시사점, 한계, 제언 등을 포함" }
                                },
                                required: ["summary", "detail"],
                                additionalProperties: false
                            }
                        },
                        required: ["purpose", "method", "result", "conclusion"],
                        additionalProperties: false
                    },
                    keywords: {
                        type: "array",
                        items: { type: "string" },
                        description: "핵심 키워드 5개"
                    },
                    application_point: { type: "string", description: "수행평가 활용 포인트 (과제 활용 방안)" }
                },
                required: ["title", "summary", "key_contents", "keywords", "application_point"],
                additionalProperties: false
            };

            response_format_option = {
                type: "json_schema",
                json_schema: {
                    name: "paper_summary",
                    schema: summarySchema,
                    strict: true
                }
            };

            const truncated = fileContent.length > 50000 ? fileContent.substring(0, 50000) + "\n...(이하 생략)" : fileContent;
            userPrompt = `다음 논문/파일 내용을 분석하여 요약해주세요:\n\n---\n${truncated}\n---`;

        } else {
            // --- MODE: DEFAULT (Assignment Helper) ---
            if (!isImage) {
                const truncated = fileContent.length > 30000 ? fileContent.substring(0, 30000) + "\n...(이하 생략)" : fileContent;
                userPrompt = `다음은 학생이 업로드한 파일(${fileName})의 내용입니다:\n\n---\n${truncated}\n---\n\n이 파일의 내용을 분석해주세요. 핵심 내용을 요약하고, 학생이 수행평가에 활용할 수 있는 핵심 포인트를 정리해주세요.`;
            }
        }

        const messages = [{ role: "system", content: systemPrompt }];

        if (isImage) {
            messages.push({
                role: "user",
                content: [
                    { type: "text", text: `이 이미지 파일(${fileName})을 분석해주세요. 내용을 요약하고, 학생이 수행평가에 활용할 수 있는 핵심 포인트를 정리해주세요.` },
                    { type: "image_url", image_url: { url: `data:${fileType};base64,${fileContent}` } }
                ]
            });
        } else {
            messages.push({ role: "user", content: userPrompt });
        }

        const response = await openai.chat.completions.create({
            model: "gpt-4o-2024-08-06",
            messages,
            response_format: response_format_option
        });

        const analysis = response.choices[0].message.content;

        return {
            success: true,
            analysis,
            fileName,
            fileType: isImage ? "image" : (isPdf ? "pdf" : "text"),
            // For chat continuation, sending raw text back might be too heavy? 
            // Ideally we store it, but for stateless simplicity we return it to client to send back.
            // But let's return it so client can hold it.
            fileContentRaw: isImage ? null : fileContent // Only return text content to client to reduce payload if image
        };

    } catch (error) {
        console.error("Upload Action Error:", error);
        return { error: error.message || "파일 업로드 실패" };
    }
}

// ---------------------------------------------------------
// 2. Chat with File Action
// ---------------------------------------------------------
export async function chatWithFileAction(message, fileContent, fileName, chatHistory) {
    try {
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

        const messages = [systemMessage];

        if (chatHistory && Array.isArray(chatHistory)) {
            const recentHistory = chatHistory.slice(-20);
            for (const msg of recentHistory) {
                messages.push({
                    role: msg.role === "assistant" ? "assistant" : "user",
                    content: msg.content,
                });
            }
        }

        messages.push({ role: "user", content: message });

        const response = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages,
        });

        return { response: response.choices[0].message.content };

    } catch (error) {
        console.error("Chat Action Error:", error);
        return { error: error.message || "채팅 오류" };
    }
}

// ---------------------------------------------------------
// 3. WolframAlpha Action
// ---------------------------------------------------------
export async function solveMathAction(input, clientAppId) {
    try {
        const appId = clientAppId || process.env.WOLFRAM_APP_ID;

        if (!appId) {
            throw new Error("Wolfram AppID 설정을 찾을 수 없습니다.");
        }

        const url = `http://api.wolframalpha.com/v2/query?appid=${appId}&input=${encodeURIComponent(input)}&output=JSON`;

        // Server-side fetch
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Wolfram API Error: ${response.statusText}`);

        const data = await response.json();
        return { data };

    } catch (error) {
        console.error("Wolfram Action Error:", error);
        return { error: error.message };
    }
}
