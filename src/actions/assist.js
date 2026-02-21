"use server";

import { createRequire } from "module";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { analyzeFileContent, chatWithAI } from "@/lib/openai";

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
      this.a = 1;
      this.b = 0;
      this.c = 0;
      this.d = 1;
      this.e = 0;
      this.f = 0;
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
  error.name = "AbortException";
  Object.assign(this, error); // Copy properties
  this.message = message;
  this.stack = error.stack;
};
global.AbortException.prototype = Object.create(Error.prototype);
global.AbortException.prototype.constructor = global.AbortException;

// ---------------------------------------------------------
// 1. File Upload & Analysis Action
// ---------------------------------------------------------
export async function uploadAndAnalyzeFileAction(formData) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      throw new Error("Unauthorized: 로그인이 필요합니다.");
    }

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

    // --- AI ANALYSIS DELEGATION ---
    const analysis = await analyzeFileContent(fileContent, fileName, mode);

    return {
      success: true,
      analysis:
        typeof analysis === "object" ? JSON.stringify(analysis) : analysis, // Client expects string or we adjust client? Keeping original behavior (stringified if object) might be safer for now, or just return object if client handles it.
      // Actually original code returned string (OpenAI content). But if we use json mode in openai.js, it returns object.
      // Let's check client usage. Assuming client expects string for display or object for parsing.
      // Ideally we should return structured data. But let's check if client parses it again.
      // If we look at original code: "const analysis = response.choices[0].message.content;" -> String.
      // If mode was summary, client likely parsed it.
      // Let's safe-guard: if object, let it be object. Next.js actions can return objects.
      // But we need to make sure component handles it.
      // For now, let's keep it consistent.

      analysis:
        typeof analysis === "string" ? analysis : JSON.stringify(analysis),
      fileName,
      fileType: isImage ? "image" : isPdf ? "pdf" : "text",
      fileContentRaw: isImage ? null : fileContent,
    };
  } catch (error) {
    console.error("Upload Action Error:", error);
    return { error: error.message || "파일 업로드 실패" };
  }
}

// ---------------------------------------------------------
// 2. Chat with File Action
// ---------------------------------------------------------
export async function chatWithFileAction(
  message,
  fileContent,
  fileName,
  chatHistory,
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      throw new Error("Unauthorized: 로그인이 필요합니다.");
    }

    const systemMessage = {
      role: "system",
      content: `당신은 학생의 수행평가를 돕는 친절한 AI 조교입니다.
사용자가 업로드한 파일을 기반으로 질문에 답변하고, 관련 내용을 설명해주세요.
답변은 한국어로 작성하고, 필요하다면 수식을 LaTeX로 표현하세요.

아래는 사용자가 업로드한 파일(${fileName})의 내용입니다:
---
${fileContent || "(파일 내용 없음)"}
---

위 파일 내용을 참고하여 사용자의 질문에 답변해주세요. 파일 내용에 기반한 정확한 답변을 제공하되, 학생이 이해하기 쉽게 설명해주세요.`,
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

    const responseContent = await chatWithAI(messages);

    return { response: responseContent };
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
    const session = await getServerSession(authOptions);
    if (!session) {
      throw new Error("Unauthorized: 로그인이 필요합니다.");
    }

    const appId = clientAppId || process.env.WOLFRAM_APP_ID;

    if (!appId) {
      throw new Error("Wolfram AppID 설정을 찾을 수 없습니다.");
    }

    const url = `http://api.wolframalpha.com/v2/query?appid=${appId}&input=${encodeURIComponent(input)}&output=JSON`;

    // Server-side fetch
    const response = await fetch(url);
    if (!response.ok)
      throw new Error(`Wolfram API Error: ${response.statusText}`);

    const data = await response.json();
    return { data };
  } catch (error) {
    console.error("Wolfram Action Error:", error);
    return { error: error.message };
  }
}
