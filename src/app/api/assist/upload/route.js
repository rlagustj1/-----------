import { NextResponse } from "next/server";
import OpenAI from "openai";
import { createRequire } from "module";

const require = createRequire(import.meta.url);

// Polyfill for DOMMatrix which is missing in Node.js environment but required by pdf-parse dependencies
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

// Polyfill DOMMatrix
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

// Polyfill AbortException if missing or if it's not a class
if (typeof AbortSignal === "undefined") {
    // ... basic shim if needed, but usually AbortSignal exists in Node 18+
}

// FIX: pdfjs-dist sometimes throws "Class constructor AbortException cannot be invoked without 'new'"
// This happens when it tries to call AbortException as a function.
// We can try to patch globals or just catch it deep inside... but patching global might work.
// Actually, pdfjs uses specific internal utils.
// The best fix is often to mock Standard globals if they are behaving strictly.
// However, the error suggests something called `AbortException()` without `new`.
// This is often a transpilation issue in the library.
// Let's try to polyfill/override standard globals related to Abort.

// Force overwrite to ensure compatibility
global.AbortException = function AbortException(message) {
    // Allow calling without 'new'
    if (!(this instanceof AbortException)) {
        return new AbortException(message);
    }
    const error = new Error(message);
    error.name = 'AbortException';
    Object.assign(this, error); // Copy properties
    this.message = message;
    this.stack = error.stack;
}
// Set prototype to inherit from Error
global.AbortException.prototype = Object.create(Error.prototype);
global.AbortException.prototype.constructor = global.AbortException;

export async function POST(req) {
    try {
        const apiKey = process.env.OPENAI_API_KEY?.trim();

        if (!apiKey || apiKey === "your_openai_api_key_here") {
            return NextResponse.json(
                { error: "OpenAI API Key가 설정되지 않았습니다. .env.local 파일을 확인해주세요." },
                { status: 500 }
            );
        }

        // FormData에서 파일 추출
        const formData = await req.formData();
        const file = formData.get("file");
        const mode = formData.get("mode"); // "summary" or undefined (default)

        if (!file) {
            return NextResponse.json({ error: "파일이 없습니다." }, { status: 400 });
        }

        // 파일을 ArrayBuffer로 읽기
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        const fileName = file.name;
        const fileType = file.type;

        // 이미지 파일인지 확인
        const isImage = fileType.startsWith("image/");
        const isPdf = fileType === "application/pdf";

        let fileContent = "";

        if (isImage) {
            // 이미지: base64로 인코딩
            fileContent = buffer.toString("base64");
        } else if (isPdf) {
            // PDF: pdf-parse로 텍스트 추출
            try {
                // Parsing PDF using pdf-parse v1.1.1 (CommonJS)
                const pdfParse = require("pdf-parse/lib/pdf-parse.js");
                const pdfData = await pdfParse(buffer);
                fileContent = pdfData.text;
            } catch (err) {
                console.error("PDF Parse Error Details:", err);
                return NextResponse.json({ error: `PDF 파일 분석 중 오류가 발생했습니다: ${err.message}` }, { status: 500 });
            }
        } else {
            // 텍스트 기반 파일: UTF-8 텍스트로 변환
            fileContent = buffer.toString("utf-8");
        }

        // OpenAI Chat Completions으로 파일 내용 분석
        const openai = new OpenAI({ apiKey });

        let systemPrompt = `당신은 학생의 수행평가를 돕는 친절한 AI 조교입니다. 
사용자가 업로드한 파일을 기반으로 질문에 답변하고, 관련 내용을 설명해주세요.
답변은 한국어로 작성하고, 필요하다면 수식을 LaTeX로 표현하세요.
파일 내용을 꼼꼼히 분석하여 학생이 이해할 수 있도록 설명해주세요.`;

        let userPrompt = "";

        let response_format_option = undefined;

        if (mode === "summary") {
            systemPrompt = `당신은 학술 논문 및 보고서 요약 전문가입니다.
사용자가 업로드한 PDF 문서의 내용을 심층적으로 분석하여 구조화된 요약본을 제공해야 합니다.
모든 내용은 한국어로 작성하고, 필요하다면 수식을 LaTeX 포맷($...$)으로 사용하세요.`;

            // Define JSON Schema for Structured Outputs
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

            // Truncate if too long (approx token limit check)
            const truncated = fileContent.length > 50000 ? fileContent.substring(0, 50000) + "\n...(이하 생략)" : fileContent;

            userPrompt = `다음 논문/파일 내용을 분석하여 요약해주세요:\n\n---\n${truncated}\n---`;
        } else {
            // Default mode (Assignment Helper)
            if (isImage) {
                // Image handling logic below
            } else {
                const truncated = fileContent.length > 30000 ? fileContent.substring(0, 30000) + "\n...(이하 생략)" : fileContent;
                userPrompt = `다음은 학생이 업로드한 파일(${fileName})의 내용입니다:\n\n---\n${truncated}\n---\n\n이 파일의 내용을 분석해주세요. 핵심 내용을 요약하고, 학생이 수행평가에 활용할 수 있는 핵심 포인트를 정리해주세요.`;
            }
        }

        const messages = [{ role: "system", content: systemPrompt }];

        if (isImage) {
            messages.push({
                role: "user",
                content: [
                    {
                        type: "text",
                        text: `이 이미지 파일(${fileName})을 분석해주세요. 내용을 요약하고, 학생이 수행평가에 활용할 수 있는 핵심 포인트를 정리해주세요.`
                    },
                    {
                        type: "image_url",
                        image_url: {
                            url: `data:${fileType};base64,${fileContent}`
                        }
                    }
                ]
            });
        } else {
            messages.push({ role: "user", content: userPrompt });
        }

        const response = await openai.chat.completions.create({
            model: "gpt-4o-2024-08-06", // Use latest model for Structured Outputs reliability
            messages,
            response_format: response_format_option
        });

        const analysis = response.choices[0].message.content;

        return NextResponse.json({
            analysis,
            fileName,
            fileType: isImage ? "image" : (isPdf ? "pdf" : "text"),
        });
    } catch (error) {
        console.error("Assist Upload Error:", error);
        return NextResponse.json(
            { error: error.message || "파일 업로드 중 오류가 발생했습니다." },
            { status: error.status || 500 }
        );
    }
}
