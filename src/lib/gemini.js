import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
// API Init - Graceful handling even if key is weird
const genAI = new GoogleGenerativeAI(API_KEY || "DUMMY_KEY");
// Fallback to gemini-2.5-flash as it is the latest standard, but we will mock if it fails.
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

const extractJSON = (text) => {
  try {
    const firstOpenBrace = text.indexOf("{");
    const firstOpenBracket = text.indexOf("[");

    let startIndex = -1;
    let endIndex = -1;

    // Determine which comes first (ignoring -1)
    if (firstOpenBrace !== -1 && (firstOpenBracket === -1 || firstOpenBrace < firstOpenBracket)) {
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
const getMockTopics = (query) => [
  {
    id: 1,
    title: `[모의 결과] ${query}와(과) 미래 사회`,
    description: `${query}에 대한 현상을 분석하고 미래 사회에 미칠 영향을 예측하는 보고서입니다.`,
    tags: ["미래", "사회", "분석"],
  },
  {
    id: 2,
    title: `[모의 결과] ${query}의 과학적 원리`,
    description: `${query}의 작동 원리와 핵심 메커니즘을 심층적으로 탐구합니다.`,
    tags: ["과학", "원리", "탐구"],
  },
  {
    id: 3,
    title: `[모의 결과] ${query} 해결을 위한 정책 제언`,
    description: `현재 ${query} 관련 문제점을 지적하고 실효성 있는 정책 대안을 제시합니다.`,
    tags: ["정책", "해결", "제언"],
  },
];

const getMockDraft = (topic) => ({
  title: topic,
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

// --- MAIN FUNCTIONS WITH FALLBACK ---

export const getTopicRecommendations = async (query, persona) => {
  console.log("Searching for:", query, "with persona:", persona);
  const prompt = `
    사용자 페르소나: ${persona}
    검색 쿼리: ${query}
    
    위 정보를 바탕으로 고등학생 수준에 적합하고 흥미로운 보고서 주제 3가지를 추천해줘.
    결과는 반드시 아래의 JSON 형식으로만 응답해줘. 다른 텍스트는 포함하지 마.
    
    [
      {
        "id": 1,
        "title": "주제 제목",
        "description": "상세 설명 (2문장 이내)",
        "tags": ["태그1", "태그2"]
      }
    ]
  `;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    return extractJSON(text);
  } catch (error) {
    console.warn("Gemini API Error (Falling back to Mock Data):", error);
    return getMockTopics(query);
  }
};

export const generateDraft = async (topic, persona) => {
  const prompt = `
    사용자 페르소나: ${persona}
    주제: ${topic}
    
    이 주제에 대한 논리적인 보고서 목차와 간단한 가이드를 작성해줘.
    결과는 반드시 아래의 JSON 형식으로만 응답해줘.
    
    {
      "title": "${topic}",
      "outline": [
        { "h": "1. 서론: ...", "p": "가이드 내용..." }
      ]
    }
  `;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    return extractJSON(text);
  } catch (error) {
    console.warn("Gemini API Error (Falling back to Mock Data):", error);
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
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    return extractJSON(text);
  } catch (error) {
    console.warn("Gemini API Error (Falling back to Mock Data):", error);
    return getMockFeedback();
  }
};
