import { NextResponse } from "next/server";
import OpenAI from "@/lib/difyClient";

const openai = new OpenAI({
  apiKey: process.env.DIFY_API_KEY || process.env.OPENAI_API_KEY,
  baseURL: process.env.DIFY_BASE_URL || "",
});

const MODEL = process.env.AI_MODEL || "gpt-4o-mini";

// ─────────────────────────────────────────────
// 검색 쿼리 생성
// ─────────────────────────────────────────────
async function generateSearchQueries(userPrompt) {
  const resp = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content: `당신은 웹 리서치 전문가입니다. 사용자의 질문에 대해 구글 검색에 최적화된 한국어 검색어 3가지를 JSON 배열로 반환하세요.
예시: ["검색어1", "검색어2", "검색어3"]
설명 없이 순수 JSON 배열만 반환하세요.`,
      },
      { role: "user", content: userPrompt },
    ],
  });

  const raw = resp.choices[0].message.content.trim();
  try {
    const cleaned = raw.replace(/```json|```/g, "").trim();
    return JSON.parse(cleaned);
  } catch {
    // 파싱 실패 시 기본 쿼리 사용
    return [userPrompt];
  }
}

// ─────────────────────────────────────────────
// DuckDuckGo HTML 검색으로 URL 추출
// ─────────────────────────────────────────────
async function searchWeb(query) {
  const encoded = encodeURIComponent(query);
  const url = `https://html.duckduckgo.com/html/?q=${encoded}&kl=kr-kr`;

  const resp = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
      Accept: "text/html",
      "Accept-Language": "ko-KR,ko;q=0.9",
    },
    signal: AbortSignal.timeout(10000),
  });

  if (!resp.ok) return [];

  const html = await resp.text();

  // DuckDuckGo 결과 링크 파싱 (정규식)
  const linkRegex = /class="result__url"[^>]*>([^<]+)<\/a>/g;
  const hrefRegex = /href="\/\/duckduckgo\.com\/l\/\?uddg=([^"&]+)/g;

  const urls = new Set();
  let m;

  // uddg= 파라미터에서 실제 URL 추출
  while ((m = hrefRegex.exec(html)) !== null && urls.size < 5) {
    try {
      const decoded = decodeURIComponent(m[1]);
      if (decoded.startsWith("http") && !decoded.includes("duckduckgo")) {
        urls.add(decoded);
      }
    } catch {}
  }

  // 백업: result__url에서 URL 추출
  if (urls.size === 0) {
    while ((m = linkRegex.exec(html)) !== null && urls.size < 5) {
      const raw = m[1].trim();
      const full = raw.startsWith("http") ? raw : `https://${raw}`;
      urls.add(full);
    }
  }

  return [...urls].slice(0, 4);
}

// ─────────────────────────────────────────────
// URL에서 본문 텍스트 스크래핑
// ─────────────────────────────────────────────
async function scrapeText(url) {
  try {
    const resp = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
        Accept: "text/html",
        "Accept-Language": "ko-KR,ko;q=0.9",
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!resp.ok) return null;

    const html = await resp.text();

    // 동적 import로 cheerio 로드
    const { load } = await import("cheerio");
    const $ = load(html);

    // 불필요한 요소 제거
    $(
      "script, style, nav, header, footer, aside, iframe, noscript, ads, [class*='ad-'], [id*='ad-']"
    ).remove();

    // 주요 본문 선택 (우선순위 순)
    const selectors = [
      "article",
      "main",
      '[role="main"]',
      ".content",
      ".post-content",
      ".entry-content",
      "#content",
      "body",
    ];

    let text = "";
    for (const sel of selectors) {
      const el = $(sel);
      if (el.length) {
        text = el.text();
        if (text.trim().length > 200) break;
      }
    }

    // 텍스트 정제
    text = text
      .replace(/\s+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
      .slice(0, 3000); // 토큰 절약을 위해 3000자 제한

    return { url, text };
  } catch (e) {
    return null;
  }
}

// ─────────────────────────────────────────────
// Map-Reduce 요약
// ─────────────────────────────────────────────
async function summarizeSources(userQuery, sources) {
  const sourcesText = sources
    .filter(Boolean)
    .map((s, i) => `[출처 ${i + 1}] ${s.url}\n${s.text}`)
    .join("\n\n---\n\n");

  const resp = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content: `당신은 웹 리서치 전문가입니다. 
수집된 여러 웹페이지의 내용을 교차 검증하고, 사용자의 질문에 대한 완성도 높은 리서치 보고서를 마크다운 형식으로 작성하세요.

[형식 요구사항]
- 제목(#)으로 시작
- 핵심 내용을 소제목(##)으로 구조화
- 중요한 수치/사실은 **굵게** 표시
- 출처를 (출처 N) 형태로 인용
- 마지막에 ## 참고 출처 섹션 포함

[주의]
- 사용자가 보고서에 직접 삽입할 수 있는 완성된 형태로 작성하세요.
- 불필요한 광고성 내용, 쿠키 동의 텍스트 등은 제외하세요.`,
      },
      {
        role: "user",
        content: `사용자 질문: ${userQuery}\n\n수집된 웹 콘텐츠:\n${sourcesText}`,
      },
    ],
  });

  return resp.choices[0].message.content;
}

// ─────────────────────────────────────────────
// 의도 분류 (Intent Classification)
// ─────────────────────────────────────────────
async function classifyIntent(query, hasContext) {
  if (!hasContext) return "web_research";

  const resp = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content: `사용자의 요청이 '현재 작성 중인 문서/글'에 대한 편집, 피드백, 요약, 문맥 관련 질문인지, 아니면 '새로운 외부 정보 검색'이 필요한 웹 리서치인지 분류하세요.
반드시 "document_task" 또는 "web_research" 중 하나만 반환하세요.
예시:
- "이 글에서 어색한 부분 찾아줘" -> document_task
- "방금 쓴 문단 요약해줘" -> document_task
- "이 내용 바탕으로 더 써줘" -> document_task
- "제어공학 최신 트렌드 찾아줘" -> web_research
- "양자역학의 개념이 뭐야?" -> web_research`,
      },
      { role: "user", content: query },
    ],
  });

  const intent = resp.choices[0].message.content.trim();
  return intent === "document_task" ? "document_task" : "web_research";
}

// ─────────────────────────────────────────────
// 문서 작업 처리 (Document Task)
// ─────────────────────────────────────────────
async function processDocumentTask(query, context) {
  const resp = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content: `당신은 사용자의 글쓰기를 돕는 AI 에이전트입니다.
현재 사용자가 작성 중인 문서의 내용(Context)을 바탕으로 사용자의 요청에 응답하세요.
문서를 직접 수정하거나, 요약하거나, 피드백을 주어야 합니다.
응답은 완성된 형태의 마크다운 포맷으로 작성하여 사용자가 바로 에디터에 삽입할 수 있도록 하세요.`,
      },
      {
        role: "user",
        content: `[현재 문서 내용]\n${context}\n\n[사용자 요청]\n${query}`,
      },
    ],
  });

  return resp.choices[0].message.content;
}

// ─────────────────────────────────────────────
// SSE 유틸리티
// ─────────────────────────────────────────────
function encodeSSE(type, payload) {
  return `data: ${JSON.stringify({ type, ...payload })}\n\n`;
}

// ─────────────────────────────────────────────
// POST Handler
// ─────────────────────────────────────────────
export async function POST(request) {
  const { query, context } = await request.json();

  if (!query?.trim()) {
    return NextResponse.json({ error: "query is required" }, { status: 400 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (type, payload) => {
        controller.enqueue(encoder.encode(encodeSSE(type, payload)));
      };

      try {
        const intent = await classifyIntent(query, !!context);

        if (intent === "document_task") {
          send("status", {
            emoji: "📄",
            message: `현재 작성 중인 문서를 분석 중입니다...`,
            step: 1,
          });

          const summary = await processDocumentTask(query, context);

          send("status", {
            emoji: "✨",
            message: `문서 분석 및 응답 작성 완료!`,
            step: 1,
            done: true,
          });

          send("result", {
            summary,
            sources: [],
          });
          return;
        }

        // ── Step 1: 검색 쿼리 생성 ──
        send("status", {
          emoji: "🔍",
          message: `'${query}' 검색 쿼리 생성 중...`,
          step: 1,
        });

        const queries = await generateSearchQueries(query);
        send("status", {
          emoji: "🔍",
          message: `검색 키워드 생성 완료: ${queries.slice(0, 2).join(", ")}`,
          step: 1,
          done: true,
        });

        // ── Step 2: 웹 검색 및 URL 수집 ──
        send("status", {
          emoji: "🌐",
          message: `가상 브라우저를 통해 웹 검색 중...`,
          step: 2,
        });

        const allUrls = new Set();
        for (const q of queries.slice(0, 2)) {
          const urls = await searchWeb(q);
          urls.forEach((u) => allUrls.add(u));
        }

        const urlList = [...allUrls].slice(0, 4);
        send("status", {
          emoji: "🌐",
          message: `관련 웹사이트 ${urlList.length}곳 발견. 콘텐츠 수집 중...`,
          step: 2,
          done: true,
        });

        // ── Step 3: 스크래핑 ──
        send("status", {
          emoji: "📄",
          message: `불필요한 태그 제거 및 본문 텍스트 정제 중...`,
          step: 3,
        });

        const scrapedResults = await Promise.all(urlList.map(scrapeText));
        const validSources = scrapedResults.filter(
          (r) => r && r.text.length > 100
        );

        send("status", {
          emoji: "📄",
          message: `${validSources.length}개 출처에서 본문 추출 완료.`,
          step: 3,
          done: true,
        });

        // ── Step 4: 요약 ──
        send("status", {
          emoji: "✍️",
          message: `정보 교차 검증 및 최종 요약 보고서 작성 중...`,
          step: 4,
        });

        const summary = await summarizeSources(query, validSources);

        send("status", {
          emoji: "✍️",
          message: `리서치 보고서 작성 완료!`,
          step: 4,
          done: true,
        });

        // ── 최종 결과 전송 ──
        send("result", {
          summary,
          sources: validSources.map((s) => s?.url).filter(Boolean),
        });
      } catch (error) {
        send("error", { message: error.message || "리서치 중 오류가 발생했습니다." });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
