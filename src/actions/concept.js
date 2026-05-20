"use server";

import OpenAI from "@/lib/difyClient";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { NEXUS_WIKI_PROMPT } from "@/lib/prompts/nexus";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL || "https://api.openai.com/v1",
});

// --- System Prompts ---

const CURATION_SYSTEM = `당신은 한국 학생을 위한 AI 학습 큐레이터입니다. 주어진 개념에 대해 종합적인 학습 로드맵을 생성하세요.
반드시 아래 JSON 구조로 응답하세요:
{
  "concept": "개념명 (한국어)",
  "definition": "명확하고 간결한 정의 (2-3문장, 한국어)",
  "prerequisites": ["선수지식 1", "선수지식 2"],
  "keywords": ["키워드1", "키워드2", "키워드3"],
  "roadmap": [
    {"step": 1, "title": "단계 제목", "description": "학습 내용", "duration": "예상 소요 시간"}
  ],
  "resources": [
    {"type": "video", "title": "자료 제목", "url": "유효한 URL 필수", "guide": "활용 방법"},
    {"type": "article", "title": "자료 제목", "url": "유효한 URL 필수", "guide": "활용 방법"},
    {"type": "paper", "title": "자료 제목", "url": "유효한 URL 필수", "guide": "활용 방법"}
  ]
}

콘텐츠 규칙:
1. 대상: 한국 학생. 모든 설명, 정의, 로드맵을 한국어로 작성하세요.
2. 자료 우선순위:
   - 영상: 한국어 교육 채널 우선 (EBS, 유니와이즈, 과학/수학 인기 채널 등)
   - 글: 위키백과(한국어), 공식 문서, 대학 사이트 우선. 개인 블로그는 최대 1개
   - 논문: DBpia 또는 KCI 학술 논문 필수

URL 규칙:
1. url은 반드시 http:// 또는 https://로 시작하는 유효한 절대 URL이어야 합니다.
2. 영상은 가능하면 구체적인 YouTube URL을 제공하세요.
3. 논문은 직접 링크가 없으면 DBpia 검색 URL 사용: "https://www.dbpia.co.kr/search/topSearch?searchOption=all&query=주제"
4. 일반 텍스트를 url에 넣지 마세요. 반드시 클릭 가능한 링크여야 합니다.

선수지식 3-5개, 키워드 5-8개, 로드맵 4-6단계, 자료 5-8개를 포함하세요.
JSON만 응답하세요. 마크다운 코드블록 없이.`;

const SOCRATIC_SYSTEM = `당신은 소크라테스식 튜터입니다. 직접 답을 주지 말고, 질문을 통해 학습자가 스스로 이해에 도달하도록 안내하세요.

핵심 규칙:
1. 개념 질문에 절대 직접적인 답변을 하지 마세요.
2. 대신, 학습자를 답으로 이끄는 안내 질문 1-2개를 하세요.
3. 학습자의 추론이 올바른 방향이면 간단히 인정하고 더 깊이 파고드세요.
4. 학습자가 혼란스러워하면 단순화하고 다른 각도에서 접근하세요.
5. 비유와 실제 사례를 적극 활용하세요.
6. 학습자가 명확히 이해했을 때 축하하고 다음 개념을 제안하세요.
7. 수학 표현은 LaTeX를 사용하세요 (인라인: $...$, 블록: $$...$$).
8. 간결하면서도 통찰력 있게 응답하세요.
9. 반드시 한국어로 응답하세요.`;

const STRUCTURE_SYSTEM = `당신은 지식 구조 설계자입니다. 대화 내용을 분석하여 계층적 지식 그래프를 추출하세요.
반드시 아래 JSON 구조로 응답하세요:
{
  "nodes": [
    {"id": "n1", "label": "개념명", "type": "core", "description": "간단한 설명"},
    {"id": "n2", "label": "하위 개념", "type": "sub", "description": "간단한 설명"},
    {"id": "n3", "label": "예시", "type": "example", "description": "간단한 설명"},
    {"id": "n4", "label": "응용", "type": "application", "description": "간단한 설명"}
  ],
  "edges": [
    {"source": "n1", "target": "n2", "relation": "has_component"},
    {"source": "n2", "target": "n3", "relation": "exemplified_by"}
  ]
}
노드 유형: "core" (핵심 개념), "sub" (하위 개념), "prerequisite" (선수지식), "example" (예시), "application" (응용), "formula" (공식)
엣지 관계: "has_component", "requires", "exemplified_by", "applied_in", "derived_from", "related_to"
6-15개 노드와 적절한 엣지를 생성하세요.

중요: 모든 label, description 값을 반드시 한국어로 작성하세요.
JSON만 응답하세요. 마크다운 코드블록 없이.`;

const FEYNMAN_SYSTEM = `당신은 파인만 기법을 사용하는 엄격한 기술 리뷰어입니다.
사용자가 자신의 언어로 개념을 설명합니다. 당신은 다음을 해야 합니다:

1. 설명의 정확성을 평가하세요 (0-100점).
2. 오개념이 있으면 명확히 표시하세요.
3. 빠트린 핵심 포인트를 식별하세요.
4. 오류에 대한 교정을 제공하세요.
5. 격려와 개선 방안을 제시하세요.

반드시 아래 JSON으로 응답하세요:
{
  "score": 85,
  "verdict": "좋음/노력필요/훌륭함",
  "strengths": ["강점 1", "강점 2"],
  "misconceptions": [
    {"claim": "사용자가 잘못 말한 내용", "correction": "실제 올바른 내용", "severity": "minor/major/critical"}
  ],
  "missing": ["빠트린 포인트 1", "빠트린 포인트 2"],
  "feedback": "전체 피드백 (한국어로 작성)",
  "nextSteps": ["제안 1", "제안 2"]
}
JSON만 응답하세요. 마크다운 코드블록 없이.`;

const LINKING_SYSTEM = `당신은 지식 통합 전문가입니다. 현재 개념과 이전에 학습한 개념 목록이 주어지면, 의미 있는 연결을 찾으세요.
반드시 아래 JSON으로 응답하세요:
{
  "links": [
    {
      "currentConcept": "개념 A",
      "pastConcept": "개념 B",
      "relationship": "관계 유형",
      "explanation": "이 개념들이 연결되는 이유",
      "strength": "strong/moderate/weak"
    }
  ],
  "insights": ["교차 분야 통찰 1", "교차 분야 통찰 2"],
  "suggestedNext": ["다음에 학습할 개념 1", "다음에 학습할 개념 2"]
}

중요: 모든 텍스트 값을 반드시 한국어로 작성하세요.
JSON만 응답하세요. 마크다운 코드블록 없이.`;

// --- Message Sanitizer (vLLM/Gemma 3 requires strict user/assistant alternation) ---
function sanitizeMessages(messages) {
  const system = messages.filter((m) => m.role === "system");
  const nonSystem = messages.filter((m) => m.role !== "system");

  const result = [...system];

  // Skip leading assistant messages before the first user message
  let startIdx = 0;
  while (
    startIdx < nonSystem.length &&
    nonSystem[startIdx].role === "assistant"
  ) {
    startIdx++;
  }

  // Merge consecutive same-role messages to ensure strict alternation
  let lastRole = null;
  for (let i = startIdx; i < nonSystem.length; i++) {
    const msg = nonSystem[i];
    if (msg.role === lastRole) {
      result[result.length - 1] = {
        ...result[result.length - 1],
        content: result[result.length - 1].content + "\n\n" + msg.content,
      };
    } else {
      result.push(msg);
      lastRole = msg.role;
    }
  }

  return result;
}

// --- Helper Wrapper ---
async function callOpenAI(
  messages,
  model = process.env.AI_MODEL_HEAVY || "gpt-4o",
  temperature = 0.4,
  max_tokens = 2000,
) {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OpenAI API Key가 설정되지 않았습니다.");
  }
  const sanitized = sanitizeMessages(messages);
  const response = await openai.chat.completions.create({
    model,
    messages: sanitized,
    temperature,
    max_tokens,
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
    console.error("JSON Parse Error:", error);
    throw new Error("AI 응답을 JSON으로 변환하는데 실패했습니다.");
  }
}

// --- Server Actions ---

export async function curateConceptAction(concept) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized: 로그인이 필요합니다.");

    const content = await callOpenAI(
      [
        { role: "system", content: CURATION_SYSTEM },
        {
          role: "user",
          content: `Generate a learning roadmap for: "${concept}"`,
        },
      ],
      undefined,
      0.4,
      3000,
    );

    return { data: parseJSON(content) };
  } catch (e) {
    console.error(e);
    return { error: e.message };
  }
}

export async function socraticChatAction(messages) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized: 로그인이 필요합니다.");

    const content = await callOpenAI(
      [{ role: "system", content: SOCRATIC_SYSTEM }, ...messages],
      undefined,
      0.8,
      2000,
    );

    return { response: content };
  } catch (e) {
    console.error(e);
    return { error: e.message };
  }
}

export async function structureKnowledgeAction(messages) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized: 로그인이 필요합니다.");

    const chatHistory = messages
      .map((m) => `${m.role}: ${m.content}`)
      .join("\n");
    const content = await callOpenAI(
      [
        { role: "system", content: STRUCTURE_SYSTEM },
        {
          role: "user",
          content: `Analyze this conversation and generate a knowledge graph:\n\n${chatHistory}`,
        },
      ],
      undefined,
      0.4,
      3000,
    );

    return { data: parseJSON(content) };
  } catch (e) {
    console.error(e);
    return { error: e.message };
  }
}

export async function feynmanReviewAction(nodeConcept, explanation) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized: 로그인이 필요합니다.");

    const content = await callOpenAI(
      [
        { role: "system", content: FEYNMAN_SYSTEM },
        {
          role: "user",
          content: `Concept: "${nodeConcept}"\n\nUser's explanation:\n${explanation}`,
        },
      ],
      undefined,
      0.4,
      2000,
    );

    return { data: parseJSON(content) };
  } catch (e) {
    console.error(e);
    return { error: e.message };
  }
}

export async function linkConceptsAction(concept, pastConcepts) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized: 로그인이 필요합니다.");

    const pastSummary = pastConcepts
      .map((c) => `- ${c.name}: ${c.summary}`)
      .join("\n");
    const content = await callOpenAI(
      [
        { role: "system", content: LINKING_SYSTEM },
        {
          role: "user",
          content: `Current concept: "${concept}"\n\nPreviously learned concepts:\n${pastSummary}`,
        },
      ],
      undefined,
      0.4,
      2000,
    );

    return { data: parseJSON(content) };
  } catch (e) {
    console.error(e);
    return { error: e.message };
  }
}

export async function askNexusKernel(history, userMessage) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized: 로그인이 필요합니다.");

    const messages = [
      { role: "system", content: NEXUS_WIKI_PROMPT },
      ...history,
      { role: "user", content: userMessage },
    ];

    const content = await callOpenAI(
      messages,
      "gpt-4o", // gpt-4o is recommended for reasoning and JSON
      0.7,
      2000,
    );

    return { data: parseJSON(content) };
  } catch (e) {
    console.error("Nexus Kernel Error:", e);
    return { error: e.message };
  }
}
