export default class DifyClient {
  constructor(options = {}) {
    this.apiKey = options.apiKey || process.env.DIFY_API_KEY || process.env.OPENAI_API_KEY;
    this.baseURL = (
      options.baseURL ||
      process.env.DIFY_BASE_URL ||
      "http://dify.phyedu.net/v1"
    ).replace(/\/$/, "");
    this.chat = {
      completions: {
        create: async (params) => {
          const { messages, response_format, model, max_tokens, temperature } =
            params;

          // OpenAI의 messages 배열을 Dify App의 query 값으로 변환
          const query = messages
            .map((m) => {
              const role =
                m.role === "system"
                  ? "System"
                  : m.role === "assistant"
                    ? "Assistant"
                    : "User";
              return `${role}: ${m.content}`;
            })
            .join("\n\n");

          let formatInstruction = "";
          if (
            response_format?.type === "json_object" ||
            response_format === "json"
          ) {
            formatInstruction =
              "\n\n(CRITICAL INSTRUCTION: You MUST return ONLY pure, raw JSON. Do NOT wrap the JSON in markdown code blocks. Do NOT use backticks (```). Your response MUST start exactly with { and end with }.)";
          }

          const difyPayload = {
            inputs: {},
            query: query + formatInstruction,
            response_mode: "blocking",
            user: "originex-user",
          };

          const endpoint = `${this.baseURL}/chat-messages`;

          const res = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${this.apiKey.replace("Bearer ", "")}`,
            },
            body: JSON.stringify(difyPayload),
          });

          if (!res.ok) {
            const err = await res.text();
            console.error("Dify API Error:", err);
            throw new Error(`Dify API Error ${res.status}: ${err}`);
          }

          const data = await res.json();

          // OpenAI의 응답 규격인 choices[0].message.content 구조로 반환 (호환성 유지)
          return {
            choices: [
              {
                message: {
                  role: "assistant",
                  content: data.answer,
                },
              },
            ],
            usage: data.metadata?.usage || {},
          };
        },
      },
    };
  }
}
