"use server";

const MODEL = process.env.AI_MODEL || "gpt-4o-mini";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL || "https://api.openai.com/v1",
});

// --- OPENAI CALLER (Unified) ---
const callAI = async (prompt, jsonMode = false, model = MODEL) => {
  try {
    const response = await openai.chat.completions.create({
      model: model,
      messages: [
        {
          role: "system",
          content: jsonMode
            ? "당신은 유능한 AI 조수입니다. 반드시 유효한 JSON으로 응답하세요."
            : "당신은 보고서 작성을 돕는 유능한 AI 조수입니다. 반드시 한국어로 응답하세요.",
        },
        { role: "user", content: prompt },
      ],
      response_format: jsonMode ? { type: "json_object" } : { type: "text" },
    });

    const content = response.choices[0].message.content;

    if (jsonMode) {
      return JSON.parse(content);
    }
    return content;
  } catch (error) {
    console.error("OpenAI API Error:", error);
    throw new Error(error.message || "OpenAI API Error");
  }
};

// --- ONEASSIST FUNCTIONS (Unified) ---

export const analyzeFileContent = async (fileContent, fileName, mode) => {
  let systemPrompt = `당신은 학생의 수행평가를 돕는 친절한 AI 조교입니다. 
사용자가 업로드한 파일을 기반으로 질문에 답변하고, 관련 내용을 설명해주세요.
답변은 한국어로 작성하고, 필요하다면 수식을 LaTeX로 표현하세요.
파일 내용을 꼼꼼히 분석하여 학생이 이해할 수 있도록 설명해주세요.`;

  let userPrompt = "";
  let jsonMode = false;

  // --- MODE: SUMMARY (Structured Output) ---
  if (mode === "summary") {
    systemPrompt = `당신은 학술 논문 및 보고서 요약 전문가입니다.
사용자가 업로드한 PDF 문서의 내용을 심층적으로 분석하여 구조화된 요약본을 제공해야 합니다.
모든 내용은 한국어로 작성하고, 필요하다면 수식을 LaTeX 포맷($...$)으로 사용하세요.

결과는 반드시 아래 JSON 형식으로만 응답해줘.

{
  "title": "논문의 제목",
  "summary": "핵심 요약 (3줄 이내)",
  "key_contents": {
    "purpose": { "summary": "요약", "detail": "상세" },
    "method": { "summary": "요약", "detail": "상세" },
    "result": { "summary": "요약", "detail": "상세" },
    "conclusion": { "summary": "요약", "detail": "상세" }
  },
  "keywords": ["키워드1", "키워드2", "키워드3", "키워드4", "키워드5"],
  "application_point": "수행평가 활용 포인트"
}`;

    const truncated =
      fileContent.length > 50000
        ? fileContent.substring(0, 50000) + "\n...(이하 생략)"
        : fileContent;
    userPrompt = `다음 논문/파일 내용을 분석하여 요약해주세요:\n\n---\n${truncated}\n---`;
    jsonMode = true;
  } else {
    // --- MODE: DEFAULT (Assignment Helper) ---
    const truncated =
      fileContent.length > 30000
        ? fileContent.substring(0, 30000) + "\n...(이하 생략)"
        : fileContent;
    userPrompt = `다음은 학생이 업로드한 파일(${fileName})의 내용입니다:\n\n---\n${truncated}\n---\n\n이 파일의 내용을 분석해주세요. 핵심 내용을 요약하고, 학생이 수행평가에 활용할 수 있는 핵심 포인트를 정리해주세요.`;
  }

  // Use callAI but we need to handle system prompt differently?
  // Actually callAI supports simple prompt. For custom system prompt we might need to expose openai client or modify callAI.
  // Let's reuse callAI logic here directly or extend callAI.
  // Extending callAI is better.

  try {
    const response = await openai.chat.completions.create({
      model: process.env.AI_MODEL_HEAVY || "gpt-4o-2024-08-06",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: jsonMode ? { type: "json_object" } : { type: "text" },
    });

    const content = response.choices[0].message.content;
    return jsonMode ? JSON.parse(content) : content;
  } catch (error) {
    console.error("Analyze Error:", error);
    throw new Error(error.message || "분석 실패");
  }
};

export const chatWithAI = async (messages) => {
  try {
    const response = await openai.chat.completions.create({
      model: MODEL,
      messages,
    });
    return response.choices[0].message.content;
  } catch (error) {
    console.error("Chat Error:", error);
    throw new Error(error.message || "채팅 실패");
  }
};

// --- MAIN FUNCTIONS ---

export const getTopicRecommendations = async (query, persona) => {
  console.log(
    "Searching for:",
    query,
    "with persona:",
    persona,
    "using OpenAI (gpt-4o-mini)",
  );
  const prompt = `
    사용자 페르소나: ${persona}
    검색 쿼리: ${query}
    
    위 정보를 바탕으로 고등학생 수준에 적합하고 흥미롭고 창의적인 보고서 주제 3가지를 추천해줘.
    결과는 반드시 아래의 JSON 형식(topics 배열)으로만 응답해줘.
    
    {
      "topics": [
        {
          "title": "주제 제목",
          "description": "주제에 대한 간단한 설명",
          "tags": ["태그1", "태그2"],
          "subject": "국어/영어/수학/사회/역사/과학/기타 중 하나",
          "difficulty": "하/중/상 중 하나",
          "estimatedLength": "예상 분량 (한 문장)",
          "evaluationPoints": ["평가 포인트 1", "평가 포인트 2", "평가 포인트 3"],
          "tips": ["팁 1", "팁 2"],
          "outline": [
            { "h": "1. 서론: ...", "p": "이 섹션에서 다룰 가이드 내용..." },
            ...
          ]
        }
      ]
    }
  `;

  const result = await callAI(prompt, true);
  return result.topics || [];
};

export const generateDraft = async (topic, persona) => {
  const prompt = `
    사용자 페르소나: ${persona}
    주제: ${topic}
    
    이 주제에 대한 "논리적인 보고서 목차"와 함께,
    - 이 주제의 난이도(하/중/상)
    - 예상 분량 (예: A4 기준 몇 쪽)
    - 학교 평가에서 어떤 부분이 중요하게 평가될지 (평가 포인트 3가지)
    - 글을 쓸 때 도움이 되는 간단한 팁 2~3가지
    를 모두 포함한 구조화된 가이드를 작성해줘.

    결과는 반드시 아래의 JSON 형식으로만 응답해줘.
    
    {
      "title": "${topic}",
      "difficulty": "하/중/상 중 하나",
      "estimatedLength": "예상 분량을 한 문장으로 설명",
      "evaluationPoints": [
        "교사가 이 보고서에서 특히 볼 만한 평가 포인트 1",
        "교사가 이 보고서에서 특히 볼 만한 평가 포인트 2",
        "교사가 이 보고서에서 특히 볼 만한 평가 포인트 3"
      ],
      "tips": [
        "글을 쓸 때 도움이 되는 구체적인 팁 1",
        "글을 쓸 때 도움이 되는 구체적인 팁 2"
      ],
      "outline": [
        { "h": "1. 서론: ...", "p": "가이드 내용..." }
      ]
    }
  `;

  return await callAI(prompt, true);
};

export const getFeedback = async (content, persona) => {
  const prompt = `
    사용자 페르소나: ${persona}
    작성된 글 내용 (Markdown 형식):
    ---
    ${content}
    ---
    
    위 마크다운 형식의 글에 대해 논리, 맞춤법, 표현 개선안을 분석해서 피드백을 줘.
    마크다운 태그(#, *, - 등)를 통해 글의 구조(제목, 목록 등)를 파악하여 더 정확한 피드백을 제공해줘.
    
    [매우 중요] 응답 JSON의 역할을 완벽히 분리해줘.
    1. suggestion 필드: 오로지 원문(text)을 대체할 "순수한 단어/구절/문장"만 적어야 해. 어떤 부연 설명("~~로 수정하세요", "오타가 있습니다" 등)이나 따옴표 기호(')도 절대 포함해서는 안 돼.
       ❌ 나쁜 예: "오타가 있으므로 '올바른 문장'으로 수정해야 합니다."
       ❌ 나쁜 예: "'올바른 문장'"
       ✅ 좋은 예: "올바른 문장"
    2. reason 필드: 왜 이렇게 수정해야 하는지 서술형 설명은 모두 이곳에만 적어.
    * 만약 suggestion 필드에 서술형 설명이나 변경 불필요한 제안이 들어가면 절대 안 돼.
    
    결과는 반드시 아래의 JSON 형식(feedbacks 배열)으로만 응답해줘.
    
    {
      "feedbacks": [
        {
          "type": "improve | logic | grammar",
          "text": "문제의 원문 부분 (마크다운 기호 포함 가능)",
          "suggestion": "대체할 순수한 단어/구절/문장 (서술형 절대 금지)",
          "reason": "제안 이유 및 도움말 (서술형 문장)"
        }
      ]
    }
  `;

  const result = await callAI(prompt, true);
  return result.feedbacks || [];
};

// 실시간 첨삭용 함수
export const getRealtimeSuggestions = async (content, persona) => {
  const prompt = `
    당신은 고등학생 수행평가용 글쓰기를 돕는 "교사 보조 AI"입니다.
    절대로 학생을 대신해 문장을 새로 창작하지 말고,
    학생이 이미 쓴 문장을 최대한 보존하면서 최소한의 수정 제안만 하세요.

    규칙:
    - 절대 문장을 새로 작성하지 말 것
    - 학생의 의도를 바꾸지 말 것
    - 수정은 최소 범위로 제안할 것
    - 수행평가 제출용으로 자연스러운 표현만 허용
    - 과도한 창의적 확장은 금지
    - [매우 중요] 응답 JSON의 역할을 완벽히 분리하세요.
       1. \`suggestion\` 필드: 오로지 원문(original_text)을 대체할 "순수한 단어/구절/문장"만 적어야 합니다. 어떠한 부연 설명("~~로 수정하세요", "오타가 있습니다" 등)이나 따옴표 기호(')도 절대 포함해서는 안 됩니다.
       2. \`reason\` 필드: 왜 이렇게 수정해야 하는지 서술형 설명은 모두 이곳에만 적습니다.
    - [중요] original_text와 suggestion에는 절대로 마크다운 기호(*, #, -, \` 등)를 포함하지 마세요. 에디터 본문의 순수 텍스트와 정확히 매칭되어야 합니다.
    - [중요] 제안하는 텍스트(suggestion)가 원문(original_text)과 완전히 동일하다면, 해당 수정안은 절대 결과에 포함하지 마세요.

    사용자 페르소나: ${persona}

    아래는 학생이 작성 중인 글의 일부입니다. (마크다운 형식이 포함되어 있어 글의 구조 파악이 용이합니다.)
    === 학생 글 시작 (Markdown) ===
    ${content}
    === 학생 글 끝 ===

    이 글에서 "가장 우선적으로 고치면 좋을 부분"만 최대 3개까지 골라 다음 항목을 채워주세요.

    - type: "grammar" (문장 표현/맞춤법/중복 표현), "logic" (논리 흐름/근거 부족), "structure" (단락 구성/전개 구조) 중 하나
    - original_text: 학생이 쓴 기존 문장 또는 구절 그대로 (마크다운 제외)
    - suggestion: 대체할 순수한 구절/문장 (마크다운 제외, 서술형 절대 금지, 따옴표 제외)
    - reason: 제안 이유 및 도움말 (서술형 문장)
    - severity: "low" | "medium" | "high" (우선순위)

    응답은 반드시 아래 JSON 형식(suggestions 배열)으로만 반환하세요.
    
    {
      "suggestions": [
        {
          "type": "grammar",
          "original_text": "원래 문장",
          "suggestion": "수정 제안 문장",
          "reason": "수정 이유를 한두 문장으로",
          "severity": "low"
        }
      ]
    }
  `;

  const result = await callAI(prompt, true);
  return result.suggestions || [];
};

// 선택된 텍스트를 고급 표현으로 변환 추천
export const getWordUpgradeSuggestions = async (selectedText) => {
  const prompt = `
    당신은 고등학생의 수행평가 보고서 작성을 돕는 국어 교사입니다.

    학생이 보고서에서 아래 텍스트를 선택하고, 더 격식 있고 학술적인 표현으로 바꾸고 싶어 합니다.

    선택된 텍스트: "${selectedText}"

  요구사항:
  - 원래 의미를 정확히 유지하면서 더 학술적이고 격식 있는 대체 표현 3개를 추천해주세요.
    - 보고서 / 논문에 적합한 어휘를 사용해주세요.
    - 각 추천에 왜 이 표현이 더 좋은지 한 문장으로 간단히 설명해주세요.

    반드시 아래 JSON 형식(suggestions 배열)으로만 응답하세요.
    
    {
    "suggestions": [
      { "word": "추천 표현", "reason": "이유를 한 문장으로" },
      { "word": "추천 표현 2", "reason": "이유를 한 문장으로" },
      { "word": "추천 표현 3", "reason": "이유를 한 문장으로" }
    ]
  }
  `;

  const result = await callAI(prompt, true);
  return result.suggestions || [];
};

// --- CONCEPT EXPLANATION (OneConcept) ---

export const getConceptExplanation = async (concept, subject) => {
  const prompt = `
    당신은 고등학생에게 교과 개념을 쉽고 명확하게 설명해주는 AI 튜터입니다.

    과목: ${subject}
  개념: ${concept}

    아래 항목을 채워서 이 개념에 대한 완전한 설명을 작성해주세요:

  1. summary: 이 개념의 핵심 설명(3~5문장, 고등학생이 이해할 수 있는 수준)
  2. keywords: 이 개념과 관련된 핵심 키워드 5개(배열)
  3. steps: 이 개념을 단계적으로 이해하기 위한 4단계 설명(배열, 각 단계는 1~2문장)
  4. example: 실생활에서 이 개념이 어떻게 적용되는지 구체적인 예시 1가지(3~4문장)
  5. relatedConcepts: 이 개념과 연관된 다른 중요 개념 3~4개(배열, 개념명만)

    반드시 아래 JSON 형식으로만 응답하세요.
    
    {
    "summary": "핵심 설명...",
      "keywords": ["키워드1", "키워드2", "키워드3", "키워드4", "키워드5"],
        "steps": [
          "1단계: ...",
          "2단계: ...",
          "3단계: ...",
          "4단계: ..."
        ],
          "example": "실생활 예시...",
            "relatedConcepts": ["연관 개념1", "연관 개념2", "연관 개념3"]
  }
  `;

  return await callAI(prompt, true);
};

// ═══════════════════════════════════════════════════════════════
// CONCEPT LEARNING MODULE - AI Functions
// ═══════════════════════════════════════════════════════════════

// --- 3.2 Preview (Light Textbook Mode) ---

export const getConceptPreview = async (concept, subject) => {
  const subjectCtx = subject
    ? `\n    분야: ${subject} (이 분야의 맥락에서 설명하세요.동일한 용어라도 반드시 ${subject} 분야에서의 의미로 해석하세요.)`
    : "";
  const prompt = `
    당신은 고등학생에게 교과 개념을 가르치는 교사입니다.

    개념: ${concept}${subjectCtx}

    이 개념에 대해 아래 4가지 섹션을 각각 3~5줄 이내로 작성하세요.
    수식은 최소화하고, 가독성을 최우선으로 하세요.
    고등학생이 1~2분 안에 읽을 수 있는 분량이어야 합니다.

    반드시 아래 JSON 형식으로만 응답하세요.

    {
    "concept_name": "${concept}",
      "definition": "이 개념의 정의 (3~5줄)",
        "why_emerged": "이 개념이 왜 등장했는가 (3~5줄, 역사적/학문적 맥락)",
          "applications": "어디에 활용되는가 (3~5줄, 실생활 + 학문적 예시)",
            "prerequisites": "이 개념을 이해하기 위해 먼저 알아야 할 것 (3~5줄)"
  }
  `;

  return await callAI(prompt, true);
};

// --- 3.3 Structure Analysis ---

export const getStructureAnalysis = async (concept, subject) => {
  const subjectCtx = subject
    ? `\n    분야: ${subject} (${subject} 분야의 관점에서 구조를 분해하세요.)`
    : "";
  const prompt = `
    당신은 개념을 구조적으로 분해하는 분석 전문가입니다.

    개념: ${concept}${subjectCtx}

    이 개념을 구성요소 단위로 분해하세요.
    각 요소에는 고유 ID, 이름, 설명, 유형을 부여하세요.

    유형(type)은 다음 중 하나: "component"(구성 요소), "condition"(전제 조건), "mechanism"(작동 원리), "context"(적용 맥락)

  4~6개의 구조 요소를 생성하세요.

    반드시 아래 JSON 형식(components 배열을 포함한 객체)으로만 응답하세요.

    {
    "components": [
      { "id": "c1", "name": "요소 이름", "description": "1~2문장 설명", "type": "component|condition|mechanism|context" }
    ]
  }
  `;

  return await callAI(prompt, true);
};

// --- 3.4 Component-based Q&A (구조 요소별 질의응답) ---

export const getComponentQuestions = async (concept, components, subject) => {
  const subjectCtx = subject ? `\n    분야: ${subject} ` : "";
  const compList = components
    .map((c) => `- ${c.id}: ${c.name} (${c.description})`)
    .join("\n");
  const prompt = `
    당신은 학생의 이해를 돕기 위해 구조 요소별 질문을 만드는 교육자입니다.

    개념: ${concept}${subjectCtx}

    이 개념은 다음과 같은 구조 요소로 분해되었습니다:
${compList}

    각 구조 요소에 대해 학생이 그 요소를 이해했는지 확인할 수 있는 질문을 1개씩 생성하세요.
    질문은 다음 방향 중 하나여야 합니다:
  - 이 요소의 역할은 무엇인가 ?
    - 이 요소가 없으면 어떻게 되는가 ?
      - 이 요소와 다른 요소의 관계는 ?
        - 이 요소를 쉽게 설명하면 ?

          또한 각 질문에 사고를 도울 힌트 1줄을 포함하세요.

    반드시 아래 JSON 형식(questions 배열을 포함한 객체)으로만 응답하세요.

    {
    "questions": [
      {
        "component_id": "c1",
        "component_name": "요소 이름",
        "question": "이 요소에 대한 질문",
        "hint": "힌트 1줄"
      }
    ]
  }
  `;

  const result = await callAI(prompt, true);
  return result.questions || [];
};

// --- 3.4 Concept Q&A Chatbot ---

export const conceptChat = async (
  concept,
  components,
  chatHistory,
  userMessage,
  subject,
) => {
  const subjectCtx = subject
    ? `\n    분야: ${subject} (반드시 이 분야의 맥락에서만 설명하세요)`
    : "";
  const compList = components
    .map((c) => `- ${c.name}: ${c.description} `)
    .join("\n");
  const history = chatHistory
    .slice(-10) // 최근 10개 메시지만 포함
    .map((m) => `${m.role === "user" ? "학생" : "교사"}: ${m.content} `)
    .join("\n");

  const prompt = `
    당신은 학생에게 개념을 설명하는 친절하고 유능한 교사입니다.
    학생이 질문하면 이해하기 쉽게 설명해주세요.

    개념: ${concept}${subjectCtx}

    이 개념의 구조 요소들:
${compList}

    지금까지의 대화:
${history || "(첫 대화)"}

    학생의 새 질문 / 메시지: ${userMessage}

  규칙:
  1. 학생의 질문에 명확하고 이해하기 쉽게 3~6문장으로 답변하세요.
    2. 예시나 비유를 적극적으로 활용하세요.
    3. 너무 학술적이지 않게, 대화체로 설명하세요.
    4. 학생이 이미 이해한 개념은 반복하지 말고 새로운 내용을 알려주세요.
    5. 대화 맥락을 고려하여 자연스럽게 이어가세요.
    6. understood_components에는 이 대화를 통해 학생이 이해했다고 판단되는 구조 요소의 이름을 넣으세요.
    7. suggestion에 학생이 다음에 물어보면 좋을 질문을 1개 제안하세요.

    반드시 아래 JSON 형식으로만 응답하세요.

    {
    "answer": "교사의 답변",
      "understood_components": ["이해한 구조 요소 이름들"],
        "suggestion": "다음에 물어보면 좋을 질문 제안"
  }
  `;

  return await callAI(prompt, true);
};

// --- 3.5 AI Connection Recommendation ---

export const getRelatedConcepts = async (concept, subject) => {
  const subjectCtx = subject ? `\n    분야: ${subject} ` : "";
  const prompt = `
    당신은 개념 간의 관계를 파악하는 학술 전문가입니다.

    개념: ${concept}${subjectCtx}

    이 개념과 관련된 다른 개념을 3~5개 추천해주세요.
    각 관계에 대해 다음 유형 중 하나를 지정하고, 그 이유를 1문장으로 설명하세요.
    유형: "inclusion"(포함), "cause"(인과), "application"(적용), "similarity"(유사), "contrast"(대조)

    반드시 아래 JSON 형식(relations 배열을 포함한 객체)으로만 응답하세요.

    {
    "relations": [
      { "target": "관련 개념 이름", "type": "inclusion|cause|application|similarity|contrast", "reason": "관계에 대한 간단한 설명" }
    ]
  }
  `;

  const result = await callAI(prompt, true);
  return result.relations || [];
};

// --- 3.6 Self Explanation Evaluation ---

export const evaluateSelfExplanation = async (concept, explanation, mode) => {
  const modeDesc =
    mode === "summary"
      ? "5줄 요약"
      : mode === "beginner"
        ? "중학생도 이해할 수 있는 설명"
        : "보고서에 쓸 수 있는 학술적 설명";
  const prompt = `
    당신은 학생의 개념 설명을 평가하는 교육 전문가입니다.
    절대로 학생의 글을 대신 다시 작성하지 마세요.
    피드백만 제공하세요.

    개념: ${concept}
    설명 모드: ${modeDesc}
    학생이 작성한 설명: ${explanation}

    다음 기준으로 평가하세요:
  1. logic_score(1~5): 논리적 완성도
  2. feedback: 전체적인 피드백(2~3문장)
  3. vague_expressions: 모호하거나 부정확한 표현 목록(배열)
  4. structure_feedback: 구조적 피드백(1~2문장)
  5. is_auto_generated: AI가 대신 쓴 것 같은지 여부

    반드시 아래 JSON 형식으로만 응답하세요.

    {
    "logic_score": 3,
      "feedback": "전체 피드백",
        "vague_expressions": ["모호한 표현1", "모호한 표현2"],
          "structure_feedback": "구조 피드백",
            "is_auto_generated": false
  }
  `;

  return await callAI(prompt, true);
};
