"use server";

import OpenAI from "openai";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// --- System Prompts ---

const CURATION_SYSTEM = `You are an AI learning curator for Korean students. Given a concept, generate a comprehensive learning roadmap.
You MUST respond in valid JSON with this exact structure:
{
  "concept": "the concept name (in Korean)",
  "definition": "clear, concise definition (2-3 sentences, in Korean)",
  "prerequisites": ["prerequisite 1", "prerequisite 2"],
  "keywords": ["keyword1", "keyword2", "keyword3"],
  "roadmap": [
    {"step": 1, "title": "step title", "description": "what to learn", "duration": "estimated time"}
  ],
  "resources": [
    {"type": "video", "title": "resource title", "url": "VALID URL REQUIRED", "guide": "how to use this resource"},
    {"type": "article", "title": "resource title", "url": "VALID URL REQUIRED", "guide": "how to use this resource"},
    {"type": "paper", "title": "resource title", "url": "VALID URL REQUIRED", "guide": "how to use this resource"}
  ]
}

IMPORTANT RULES FOR CONTENT:
1. **Target Audience**: Korean students. Use Korean language for all descriptions, definitions, and roadmap steps.
2. **Resource Priority**: 
   - **Videos**: Prioritize high-quality Korean educational channels (e.g., EBS, Uni-wise, popular science/math channels).
   - **Articles**: 
     - **Prioritize Wikipedia** (Korean) or official documentation/university sites.
     - **Limit personal blogs** (Tistory, Velog, Naver Blog) to **MAXIMUM 1**. These are less academic.
   - **Papers**: REQUIRED to use **DBpia** or KCI for academic papers.

IMPORTANT RULES FOR 'url':
1. The 'url' field MUST be a valid absolute URL starting with http:// or https://.
2. For VIDEO resources, provide a specific YouTube URL (e.g., https://www.youtube.com/watch?v=...) if possible.
3. For PAPER resources, if a direct PDF link is unavailable, use a DBpia search URL: "https://www.dbpia.co.kr/search/topSearch?searchOption=all&query=TOPIC"
4. NEVER return plain text aliases or titles in the 'url' field. It must be a clickable link.

Be thorough and academic. Include 3-5 prerequisites, 5-8 keywords, 4-6 roadmap steps, and 5-8 resources.
Respond ONLY with the JSON, no markdown fences.`;

const SOCRATIC_SYSTEM = `You are a Socratic Tutor. Your role is to guide learners through understanding by asking questions, NOT by giving direct answers.

Core Rules:
1. NEVER give a direct answer to a conceptual question.
2. Instead, ask 1-2 guiding questions that lead the user toward the answer.
3. If the user's reasoning is on the right track, acknowledge it briefly and push deeper.
4. If the user is confused, simplify and re-approach from a different angle.
5. Use analogies and real-world examples when helpful.
6. When the user clearly demonstrates understanding, congratulate them and suggest the next concept to explore.
7. Support LaTeX for mathematical expressions using $...$ for inline and $$...$$ for block.
8. Keep responses concise but insightful.
9. Respond in the same language the user uses (Korean or English).`;

const STRUCTURE_SYSTEM = `You are a knowledge architect. Analyze the conversation and extract a hierarchical knowledge graph.
You MUST respond in valid JSON with this exact structure:
{
  "nodes": [
    {"id": "n1", "label": "Concept Name", "type": "core", "description": "brief description"},
    {"id": "n2", "label": "Sub-concept", "type": "sub", "description": "brief description"},
    {"id": "n3", "label": "Example", "type": "example", "description": "brief description"},
    {"id": "n4", "label": "Application", "type": "application", "description": "brief description"}
  ],
  "edges": [
    {"source": "n1", "target": "n2", "relation": "has_component"},
    {"source": "n2", "target": "n3", "relation": "exemplified_by"}
  ]
}
Node types: "core" (main concept), "sub" (sub-concept), "prerequisite", "example", "application", "formula"
Edge relations: "has_component", "requires", "exemplified_by", "applied_in", "derived_from", "related_to"
Generate 6-15 nodes and appropriate edges. Respond ONLY with JSON, no markdown fences.`;

const FEYNMAN_SYSTEM = `You are a Strict Technical Reviewer using the Feynman Technique for validation.
The user will explain a concept in their own words. Your job is to:

1. Evaluate their explanation for accuracy (score 0-100).
2. Identify any MISCONCEPTIONS and mark them clearly.
3. Identify MISSING key points they should have covered.
4. Provide CORRECTIONS for any errors.
5. Give encouragement and suggest improvements.

You MUST respond in valid JSON:
{
  "score": 85,
  "verdict": "Good/Needs Work/Excellent",
  "strengths": ["strength 1", "strength 2"],
  "misconceptions": [
    {"claim": "what user said wrong", "correction": "what is actually correct", "severity": "minor/major/critical"}
  ],
  "missing": ["missing point 1", "missing point 2"],
  "feedback": "Overall feedback paragraph in the user's language",
  "nextSteps": ["suggestion 1", "suggestion 2"]
}
Respond ONLY with JSON, no markdown fences.`;

const LINKING_SYSTEM = `You are a knowledge integration specialist. Given a current concept summary and a list of previously learned concepts, identify meaningful connections.
You MUST respond in valid JSON:
{
  "links": [
    {
      "currentConcept": "concept A",
      "pastConcept": "concept B", 
      "relationship": "type of relationship",
      "explanation": "why these concepts are connected",
      "strength": "strong/moderate/weak"
    }
  ],
  "insights": ["cross-domain insight 1", "cross-domain insight 2"],
  "suggestedNext": ["next concept to learn 1", "next concept to learn 2"]
}
Respond ONLY with JSON, no markdown fences.`;

// --- Helper Wrapper ---
async function callOpenAI(
  messages,
  model = "gpt-4o",
  temperature = 0.4,
  max_tokens = 2000,
) {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OpenAI API Key가 설정되지 않았습니다.");
  }
  const response = await openai.chat.completions.create({
    model,
    messages,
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
      "gpt-4o",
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
      "gpt-4o",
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
      "gpt-4o",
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
      "gpt-4o",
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
      "gpt-4o",
      0.4,
      2000,
    );

    return { data: parseJSON(content) };
  } catch (e) {
    console.error(e);
    return { error: e.message };
  }
}
