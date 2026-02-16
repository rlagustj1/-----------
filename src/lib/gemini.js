const OPENAI_URL = "/api/openai";
const MODEL = "gpt-4o-mini";

const extractJSON = (text) => {
  try {
    const firstOpenBrace = text.indexOf("{");
    const firstOpenBracket = text.indexOf("[");

    let startIndex = -1;
    let endIndex = -1;

    if (
      firstOpenBrace !== -1 &&
      (firstOpenBracket === -1 || firstOpenBrace < firstOpenBracket)
    ) {
      startIndex = firstOpenBrace;
      endIndex = text.lastIndexOf("}") + 1;
    } else if (firstOpenBracket !== -1) {
      startIndex = firstOpenBracket;
      endIndex = text.lastIndexOf("]") + 1;
    }

    if (startIndex !== -1 && endIndex !== -1) {
      return JSON.parse(text.substring(startIndex, endIndex));
    }

    return JSON.parse(text);
  } catch (e) {
    console.error("JSON Parse Error. Raw text:", text);
    throw new Error("AI 응답을 해석하는 데 실패했습니다.");
  }
};

// --- MOCK DATA GENERATORS ---
// getTopicRecommendations 의 "구조화된 출력" 형태와 최대한 비슷하게 맞춘 목업 데이터
const getMockTopics = (query) => [
  {
    id: 1,
    title: `[모의 결과] ${query}와(과) 미래 사회`,
    description: `${query}에 대한 현상을 분석하고 미래 사회에 미칠 영향을 예측하는 보고서입니다.`,
    tags: ["미래", "사회", "분석"],
    subject: "사회",
    reason:
      "현재와 미래 사회를 연결해서 생각해 볼 수 있어, 고등학생 수준에서 흥미와 사고력을 함께 자극하는 주제입니다.",
    difficulty: "중",
    outline: [
      "주제와 관련된 현재 기술/사회 현황 정리",
      "미래 사회에서 예상되는 변화 시나리오 정리",
      "긍정적/부정적 영향 비교 및 나의 의견 제시",
    ],
  },
  {
    id: 2,
    title: `[모의 결과] ${query}의 과학적 원리`,
    description: `${query}의 작동 원리와 핵심 메커니즘을 심층적으로 탐구합니다.`,
    tags: ["과학", "원리", "탐구"],
    subject: "과학",
    reason:
      "실생활 또는 흥미로운 사례와 연결해 개념을 설명할 수 있어, 탐구 보고서로 전개하기 좋습니다.",
    difficulty: "상",
    outline: [
      "관련 핵심 개념 및 용어 정리",
      "대표 실험/사례를 통한 원리 설명",
      "기술 응용 또는 사회적 영향 정리",
    ],
  },
  {
    id: 3,
    title: `[모의 결과] ${query} 해결을 위한 정책 제언`,
    description: `현재 ${query} 관련 문제점을 지적하고 실효성 있는 정책 대안을 제시합니다.`,
    tags: ["정책", "해결", "제언"],
    subject: "사회",
    reason:
      "문제 분석 → 원인 파악 → 대안 제시의 구조로 글을 쓸 수 있어, 논리적 글쓰기 연습에 적합한 주제입니다.",
    difficulty: "중",
    outline: [
      "현재 나타나는 구체적인 문제 상황 정리",
      "문제의 원인과 이해관계자 분석",
      "실행 가능한 정책 대안 및 기대 효과 서술",
    ],
  },
];

const getMockDraft = (topic) => ({
  title: topic,
  difficulty: "중",
  estimatedLength: "A4 기준 약 3~4쪽 분량",
  evaluationPoints: [
    "주제와 관련된 핵심 개념을 정확하게 이해하고 설명했는가",
    "자료 조사 및 출처 표기가 충실한가",
    "서론-본론-결론의 구조가 논리적으로 이어지는가",
  ],
  tips: [
    "서론에서는 이 주제를 선택한 개인적인 동기와 사회적/학문적 의미를 함께 언급해 보세요.",
    "본론에서는 최소 2개 이상의 자료(논문, 기사, 도서 등)를 비교·분석하는 형식으로 깊이를 더해보세요.",
    "결론에서는 단순 요약을 넘어서, 앞으로의 전망이나 나만의 제언을 1~2가지 정도 정리해 보세요.",
  ],
  outline: [
    {
      h: "1. 서론: 연구의 배경 및 목적",
      p: "주제를 선정하게 된 동기와 보고서의 핵심 목표를 서술합니다.",
    },
    {
      h: "2. 본론 (1): 이론적 배경",
      p: "관련된 핵심 개념과 선행 연구 자료를 정리합니다.",
    },
    {
      h: "3. 본론 (2): 현상 분석 및 문제 제기",
      p: "현재 발생하고 있는 주요 이슈와 쟁점을 데이터 중심으로 분석합니다.",
    },
    {
      h: "4. 결론: 시사점 및 제언",
      p: "분석 내용을 종합하여 나만의 결론을 도출하고 향후 전망을 제시합니다.",
    },
  ],
});

const getMockFeedback = () => [
  {
    type: "improve",
    text: "급격한 발전",
    suggestion:
      '"비약적인 진보" 혹은 "혁신적인 성장"이라는 표현이 더 학술적입니다.',
  },
  {
    type: "logic",
    text: "보호받기 어렵다",
    suggestion:
      "이 주장을 뒷받침할 구체적인 저작권법 판례나 조항을 인용하는 것이 좋습니다.",
  },
  {
    type: "grammar",
    text: "기술의대응",
    suggestion: '"기술의 대응" (띄어쓰기 오류)',
  },
];

// 실시간 첨삭용 목업 데이터
const getMockRealtimeSuggestions = () => [
  {
    type: "grammar",
    original_text: "급격한 발전으로 인해",
    suggestion: "비약적인 진보로 인해",
    reason: "더 학술적이고 수행평가 보고서에 어울리는 표현입니다.",
    severity: "low",
  },
  {
    type: "logic",
    original_text: "그래서 이런 문제들이 생긴다.",
    suggestion: "따라서 위와 같은 원인으로 인해 이러한 문제들이 발생한다.",
    reason:
      "원인과 결과의 인과 관계를 조금 더 명확하게 연결해 주는 표현입니다.",
    severity: "medium",
  },
  {
    type: "structure",
    original_text: "결론 부분 전체",
    suggestion:
      "결론에서는 핵심 주장만 간단히 정리하고, 개인적인 의견과 앞으로의 과제를 1~2문장으로 덧붙이는 것이 좋습니다.",
    reason:
      "결론 단락이 지나치게 길거나 새로운 내용을 도입하는 것을 방지하기 위한 구조적 안내입니다.",
    severity: "high",
  },
];

// --- OPENAI CALLER (INTERNAL PROXY) ---
const callAI = async (prompt) => {
  const response = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      prompt: prompt,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      errorData.error || `OpenAI API error: ${response.statusText}`,
    );
  }

  const data = await response.json();
  return data.response;
};

// --- MAIN FUNCTIONS WITH FALLBACK ---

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
    
    위 정보를 바탕으로 고등학생 수준에 적합하고 흥미로운 보고서 주제 3가지를 추천해줘.
    각 주제는 "보고서에 바로 쓸 수 있을 정도로" 구조화된 정보를 포함해야 한다.

    결과는 반드시 아래의 JSON 형식으로만 응답해줘. 다른 텍스트는 포함하지 마.
    
    [
      {
        "id": 1,
        "title": "주제 제목",
        "description": "주제에 대한 간단한 설명 (2문장 이내)",
        "tags": ["태그1", "태그2"],
        "subject": "국어/영어/수학/사회/역사/과학/기타 중 하나를 고르기",
        "reason": "이 주제가 왜 이 페르소나(학생)에게 적합한지 한 문단 이내로 설명",
        "difficulty": "하/중/상 중 하나",
        "outline": [
          "1번 소제목 또는 탐구 방향",
          "2번 소제목 또는 탐구 방향",
          "3번 소제목 또는 탐구 방향"
        ]
      }
    ]
  `;

  try {
    const text = await callAI(prompt);
    return extractJSON(text);
  } catch (error) {
    console.warn("OpenAI API Error (Falling back to Mock Data):", error);
    return getMockTopics(query);
  }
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

  try {
    const text = await callAI(prompt);
    return extractJSON(text);
  } catch (error) {
    console.warn("OpenAI API Error (Falling back to Mock Data):", error);
    return getMockDraft(topic);
  }
};

export const getFeedback = async (content, persona) => {
  const prompt = `
    작성된 글 내용: ${content}
    사용자 페르소나: ${persona}
    
    이 글에 대해 논리, 맞춤법, 표현 개선안을 분석해서 피드백을 줘.
    결과는 반드시 아래의 JSON 형식으로만 응답해줘.
    
    [
      {
        "type": "improve | logic | grammar",
        "text": "문제의 원문 부분",
        "suggestion": "AI의 수정 제안"
      }
    ]
  `;

  try {
    const text = await callAI(prompt);
    return extractJSON(text);
  } catch (error) {
    console.warn("OpenAI API Error (Falling back to Mock Data):", error);
    return getMockFeedback();
  }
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

    사용자 페르소나: ${persona}

    아래는 학생이 작성 중인 글의 일부입니다. (HTML 형식이 포함될 수 있으니, 태그는 무시하고 텍스트만 기준으로 분석하세요.)
    === 학생 글 시작 ===
    ${content}
    === 학생 글 끝 ===

    이 글에서 "가장 우선적으로 고치면 좋을 부분"만 최대 3개까지 골라 다음 항목을 채워주세요.

    - type: "grammar" (문장 표현/맞춤법/중복 표현), "logic" (논리 흐름/근거 부족), "structure" (단락 구성/전개 구조) 중 하나
    - original_text: 학생이 쓴 기존 문장 또는 구절 그대로
    - suggestion: 기존 문장을 크게 바꾸지 않는 선에서의 수정 제안
    - reason: 왜 이렇게 바꾸면 좋은지, 간단한 이유
    - severity: "low" | "medium" | "high" (우선순위)

    응답은 반드시 아래 JSON 형식의 배열로만 반환하세요. 다른 설명 문장은 절대 포함하지 마세요.

    [
      {
        "type": "grammar",
        "original_text": "원래 문장",
        "suggestion": "수정 제안 문장",
        "reason": "수정 이유를 한두 문장으로",
        "severity": "low"
      }
    ]
  `;

  try {
    const text = await callAI(prompt);
    return extractJSON(text);
  } catch (error) {
    console.warn("OpenAI API Error (Falling back to Mock Data):", error);
    return getMockRealtimeSuggestions();
  }
};

// 단어 업그레이드 추천용 목업 데이터
const getMockWordUpgrades = (word) => [
  {
    word: "비약적인 발전",
    reason: "학술 보고서에 자주 쓰이는 격식 있는 표현입니다.",
  },
  {
    word: "혁신적인 진보",
    reason: "기술·사회 분야에서 권위 있는 어감을 줍니다.",
  },
  { word: "획기적인 성장", reason: "성과를 강조할 때 적합한 고급 표현입니다." },
];

// 선택된 텍스트를 고급 표현으로 변환 추천
export const getWordUpgradeSuggestions = async (selectedText) => {
  const prompt = `
    당신은 고등학생의 수행평가 보고서 작성을 돕는 국어 교사입니다.

    학생이 보고서에서 아래 텍스트를 선택하고, 더 격식 있고 학술적인 표현으로 바꾸고 싶어 합니다.

    선택된 텍스트: "${selectedText}"

    요구사항:
    - 원래 의미를 정확히 유지하면서 더 학술적이고 격식 있는 대체 표현 3개를 추천해주세요.
    - 보고서/논문에 적합한 어휘를 사용해주세요.
    - 각 추천에 왜 이 표현이 더 좋은지 한 문장으로 간단히 설명해주세요.

    반드시 아래 JSON 형식으로만 응답하세요. 다른 설명은 포함하지 마세요.

    [
      { "word": "추천 표현", "reason": "이유를 한 문장으로" },
      { "word": "추천 표현 2", "reason": "이유를 한 문장으로" },
      { "word": "추천 표현 3", "reason": "이유를 한 문장으로" }
    ]
  `;

  try {
    const text = await callAI(prompt);
    return extractJSON(text);
  } catch (error) {
    console.warn("Word upgrade fallback to mock:", error);
    return getMockWordUpgrades(selectedText);
  }
};

// --- CONCEPT EXPLANATION (OneConcept) ---

const getMockConceptExplanation = (concept, subject) => ({
  summary: `${concept}은(는) ${subject} 분야의 핵심 개념으로, 학문적으로 매우 중요한 주제입니다. 이 개념을 이해하면 관련 현상들을 체계적으로 분석하고 설명할 수 있습니다. 기본 원리부터 응용까지 단계적으로 학습하면 깊은 이해에 도달할 수 있습니다.`,
  keywords: [concept, `${subject}`, "핵심 원리", "분석 방법", "응용"],
  steps: [
    `${concept}의 기본 정의와 배경을 이해합니다.`,
    `핵심 원리와 메커니즘을 파악합니다.`,
    `구체적인 사례와 예시를 통해 개념을 적용해봅니다.`,
    `관련 개념들과의 연결고리를 찾아 통합적으로 이해합니다.`,
  ],
  example: `일상생활에서 ${concept}의 원리를 찾아볼 수 있습니다. 예를 들어, 우리 주변의 다양한 현상들이 이 개념과 밀접하게 연관되어 있으며, 이를 이해하면 세상을 보는 시각이 넓어집니다.`,
  relatedConcepts: ["에너지 보존", "시스템 분석", "과학적 방법론"],
});

export const getConceptExplanation = async (concept, subject) => {
  const prompt = `
    당신은 고등학생에게 교과 개념을 쉽고 명확하게 설명해주는 AI 튜터입니다.

    과목: ${subject}
    개념: ${concept}

    아래 항목을 채워서 이 개념에 대한 완전한 설명을 작성해주세요:

    1. summary: 이 개념의 핵심 설명 (3~5문장, 고등학생이 이해할 수 있는 수준)
    2. keywords: 이 개념과 관련된 핵심 키워드 5개 (배열)
    3. steps: 이 개념을 단계적으로 이해하기 위한 4단계 설명 (배열, 각 단계는 1~2문장)
    4. example: 실생활에서 이 개념이 어떻게 적용되는지 구체적인 예시 1가지 (3~4문장)
    5. relatedConcepts: 이 개념과 연관된 다른 중요 개념 3~4개 (배열, 개념명만)

    반드시 아래 JSON 형식으로만 응답하세요. 다른 설명은 포함하지 마세요.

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

  try {
    const text = await callAI(prompt);
    return extractJSON(text);
  } catch (error) {
    console.warn("Concept explanation fallback to mock:", error);
    return getMockConceptExplanation(concept, subject);
  }
};

// ═══════════════════════════════════════════════════════════════
// CONCEPT LEARNING MODULE - AI Functions
// ═══════════════════════════════════════════════════════════════

// --- 3.2 Preview (Light Textbook Mode) ---
const getMockConceptPreview = (concept) => ({
  concept_name: concept,
  definition: `${concept}은(는) 특정 현상이나 원리를 설명하기 위해 사용되는 핵심 개념입니다. 이 개념은 학문적으로 중요한 의미를 가지며, 다양한 분야에서 활용됩니다. 기본적인 이해를 통해 관련 현상을 체계적으로 분석할 수 있습니다.`,
  why_emerged: `${concept} 개념은 자연 현상이나 사회적 문제를 설명하기 위한 필요에서 등장했습니다. 기존의 개념만으로는 설명할 수 없는 현상들이 발견되면서, 새로운 프레임워크가 필요했고 이 과정에서 체계화되었습니다.`,
  applications: `${concept}은(는) 일상생활에서부터 첨단 과학 연구까지 폭넓게 적용됩니다. 실생활에서는 다양한 기기와 시스템의 작동 원리를 이해하는 데 도움이 되며, 학문적으로는 후속 연구와 이론 발전의 기반이 됩니다.`,
  prerequisites: `${concept}을(를) 이해하기 위해서는 기본적인 관련 용어와 원리에 대한 사전 지식이 필요합니다. 특히 해당 분야의 기초 개념을 먼저 숙지하면 더 깊은 이해가 가능합니다.`,
});

export const getConceptPreview = async (concept, subject) => {
  const subjectCtx = subject
    ? `\n    분야: ${subject} (이 분야의 맥락에서 설명하세요. 동일한 용어라도 반드시 ${subject} 분야에서의 의미로 해석하세요.)`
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
  try {
    const text = await callAI(prompt);
    return extractJSON(text);
  } catch (error) {
    console.warn("Concept preview fallback:", error);
    return getMockConceptPreview(concept);
  }
};

// --- 3.3 Structure Analysis ---
const getMockStructureAnalysis = (concept) => ({
  components: [
    {
      id: "c1",
      name: "핵심 원리",
      description: `${concept}의 기본이 되는 핵심 원리와 법칙`,
      type: "mechanism",
    },
    {
      id: "c2",
      name: "구성 요소",
      description: "이 개념을 이루는 주요 구성 요소들",
      type: "component",
    },
    {
      id: "c3",
      name: "전제 조건",
      description: "이 개념이 성립하기 위한 필수 조건",
      type: "condition",
    },
    {
      id: "c4",
      name: "적용 맥락",
      description: "이 개념이 적용되는 구체적인 상황과 맥락",
      type: "context",
    },
  ],
});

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

    반드시 아래 JSON 형식으로만 응답하세요.

    {
      "components": [
        { "id": "c1", "name": "요소 이름", "description": "1~2문장 설명", "type": "component|condition|mechanism|context" }
      ]
    }
  `;
  try {
    const text = await callAI(prompt);
    return extractJSON(text);
  } catch (error) {
    console.warn("Structure analysis fallback:", error);
    return getMockStructureAnalysis(concept);
  }
};

// --- 3.4 Component-based Q&A (구조 요소별 질의응답) ---
const getMockComponentQuestions = (components) =>
  components.map((c) => ({
    component_id: c.id,
    component_name: c.name,
    question: `"${c.name}"이(가) 이 개념에서 왜 중요한 역할을 하는지 설명해보세요.`,
    hint: `${c.description}에 대해 생각해보세요.`,
  }));

export const getComponentQuestions = async (concept, components, subject) => {
  const subjectCtx = subject ? `\n    분야: ${subject}` : "";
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
    - 이 요소의 역할은 무엇인가?
    - 이 요소가 없으면 어떻게 되는가?
    - 이 요소와 다른 요소의 관계는?
    - 이 요소를 쉽게 설명하면?

    또한 각 질문에 사고를 도울 힌트 1줄을 포함하세요.

    반드시 아래 JSON 형식으로만 응답하세요.

    [
      {
        "component_id": "c1",
        "component_name": "요소 이름",
        "question": "이 요소에 대한 질문",
        "hint": "힌트 1줄"
      }
    ]
  `;
  try {
    const text = await callAI(prompt);
    return extractJSON(text);
  } catch (error) {
    console.warn("Component questions fallback:", error);
    return getMockComponentQuestions(components);
  }
};

// --- 3.4 Concept Q&A Chatbot ---
const getMockChatResponse = (userMessage) => ({
  answer: `좋은 질문입니다! "${userMessage}"에 대해 설명드리겠습니다. 이 개념은 특정 조건 하에서 작동하는 원리로, 실생활에서도 다양하게 활용됩니다. 핵심은 구성 요소들이 서로 어떻게 상호작용하는지를 이해하는 것입니다.`,
  understood_components: [],
  suggestion: "이 개념의 적용 사례에 대해서도 물어보시면 좋겠습니다.",
});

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
    .map((c) => `- ${c.name}: ${c.description}`)
    .join("\n");
  const history = chatHistory
    .slice(-10) // 최근 10개 메시지만 포함
    .map((m) => `${m.role === "user" ? "학생" : "교사"}: ${m.content}`)
    .join("\n");

  const prompt = `
    당신은 학생에게 개념을 설명하는 친절하고 유능한 교사입니다.
    학생이 질문하면 이해하기 쉽게 설명해주세요.

    개념: ${concept}${subjectCtx}

    이 개념의 구조 요소들:
${compList}

    지금까지의 대화:
${history || "(첫 대화)"}

    학생의 새 질문/메시지: ${userMessage}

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
  try {
    const text = await callAI(prompt);
    return extractJSON(text);
  } catch (error) {
    console.warn("Concept chat fallback:", error);
    return getMockChatResponse(userMessage);
  }
};

// --- 3.5 AI Connection Recommendation ---
const getMockRelatedConcepts = () => [
  {
    target: "관련 개념 예시 1",
    type: "inclusion",
    reason: "이 개념을 포함하는 상위 개념입니다.",
  },
  {
    target: "관련 개념 예시 2",
    type: "similarity",
    reason: "비슷한 원리로 작동합니다.",
  },
];

export const getRelatedConcepts = async (concept, subject) => {
  const subjectCtx = subject ? `\n    분야: ${subject}` : "";
  const prompt = `
    당신은 개념 간의 관계를 파악하는 학술 전문가입니다.

    개념: ${concept}${subjectCtx}

    이 개념과 관련된 다른 개념을 3~5개 추천해주세요.
    각 관계에 대해 다음 유형 중 하나를 지정하고, 그 이유를 1문장으로 설명하세요.
    유형: "inclusion"(포함), "cause"(인과), "application"(적용), "similarity"(유사), "contrast"(대조)

    반드시 아래 JSON 배열 형식으로만 응답하세요.

    [
      { "target": "관련 개념 이름", "type": "inclusion|cause|application|similarity|contrast", "reason": "관계에 대한 간단한 설명" }
    ]
  `;
  try {
    const text = await callAI(prompt);
    return extractJSON(text);
  } catch (error) {
    console.warn("Related concepts fallback:", error);
    return getMockRelatedConcepts();
  }
};

// --- 3.6 Self Explanation Evaluation ---
const getMockSelfExplanationEval = () => ({
  logic_score: 3,
  feedback:
    "전체적인 흐름은 잘 잡혀 있습니다. 몇 가지 표현이 모호하여 구체화하면 더 좋겠습니다.",
  vague_expressions: ["이런 것들", "관련된 부분"],
  structure_feedback:
    "도입부에서 개념의 핵심을 먼저 제시한 후 세부 설명으로 이어가면 논리적 흐름이 더 자연스러워집니다.",
  is_auto_generated: false,
});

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
    1. logic_score (1~5): 논리적 완성도
    2. feedback: 전체적인 피드백 (2~3문장)
    3. vague_expressions: 모호하거나 부정확한 표현 목록 (배열)
    4. structure_feedback: 구조적 피드백 (1~2문장)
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
  try {
    const text = await callAI(prompt);
    return extractJSON(text);
  } catch (error) {
    console.warn("Self explanation eval fallback:", error);
    return getMockSelfExplanationEval();
  }
};
