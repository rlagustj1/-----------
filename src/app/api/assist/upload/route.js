import { NextResponse } from "next/server";
import OpenAI from "openai";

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
                // Dynamic import to avoid build issues with CommonJS library
                const pdfParse = (await import("pdf-parse")).default;
                const pdfData = await pdfParse(buffer);
                fileContent = pdfData.text;
            } catch (err) {
                console.error("PDF Parse Error:", err);
                return NextResponse.json({ error: "PDF 파일 분석 중 오류가 발생했습니다." }, { status: 500 });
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

        if (mode === "summary") {
            systemPrompt = `당신은 학술 논문 및 보고서 요약 전문가입니다.
사용자가 업로드한 PDF 문서의 내용을 심층적으로 분석하여 구조화된 요약본을 작성해야 합니다.
다음 형식을 사용하여 Markdown으로 출력하세요:

# [논문 제목]
## 1. 핵심 요약 (3줄 이내)
## 2. 주요 내용 (연구 목적, 방법, 결과, 결론 순으로)
## 3. 핵심 키워드 (5개)
## 4. 수행평가 활용 포인트 (이 논문을 과제에 어떻게 활용할 수 있을지 제안)

모든 내용은 한국어로 작성하세요. 수식은 LaTeX 포맷($...$)을 사용하세요.`;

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
            model: "gpt-4o", // Use GPT-4o for better analysis
            messages,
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
