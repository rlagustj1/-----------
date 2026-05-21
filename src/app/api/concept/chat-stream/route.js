import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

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

/**
 * Sanitize messages for strict user/assistant alternation
 */
function sanitizeMessages(messages) {
  const system = messages.filter((m) => m.role === "system");
  const nonSystem = messages.filter((m) => m.role !== "system");

  const result = [...system];

  let startIdx = 0;
  while (
    startIdx < nonSystem.length &&
    nonSystem[startIdx].role === "assistant"
  ) {
    startIdx++;
  }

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

export async function POST(request) {
  // Auth check
  const session = await getServerSession(authOptions);
  if (!session) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  let messages;
  try {
    const body = await request.json();
    messages = body.messages;
    if (!Array.isArray(messages) || messages.length === 0) {
      throw new Error("messages 배열이 필요합니다.");
    }
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Build Dify query from messages
  const sanitized = sanitizeMessages([
    { role: "system", content: SOCRATIC_SYSTEM },
    ...messages,
  ]);

  const query = sanitized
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

  const apiKey = (process.env.OPENAI_API_KEY || "").replace("Bearer ", "");
  const baseURL = (
    process.env.OPENAI_BASE_URL || "http://dify.phyedu.net/v1"
  ).replace(/\/$/, "");

  const difyPayload = {
    inputs: {},
    query,
    response_mode: "streaming",
    user: `originex-${session.user?.id || "anon"}`,
  };

  let difyRes;
  try {
    difyRes = await fetch(`${baseURL}/chat-messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(difyPayload),
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: "Dify 연결 실패: " + e.message }), {
      status: 502,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!difyRes.ok) {
    const errText = await difyRes.text();
    console.error("Dify Streaming Error:", errText);
    return new Response(
      JSON.stringify({ error: `Dify API Error ${difyRes.status}: ${errText}` }),
      { status: difyRes.status, headers: { "Content-Type": "application/json" } },
    );
  }

  // Pipe Dify SSE → client SSE
  // Dify sends: data: {"event":"agent_message","answer":"...", ...}
  // We forward chunks as: data: {"token":"..."}
  // And send: data: [DONE] at the end
  const encoder = new TextEncoder();
  const difyReader = difyRes.body.getReader();

  const stream = new ReadableStream({
    async start(controller) {
      const decoder = new TextDecoder();
      let buffer = "";

      try {
        while (true) {
          const { done, value } = await difyReader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          // Keep the last potentially incomplete line in buffer
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;

            const jsonStr = trimmed.slice(5).trim();
            if (jsonStr === "[DONE]") {
              controller.enqueue(encoder.encode("data: [DONE]\n\n"));
              continue;
            }

            try {
              const evt = JSON.parse(jsonStr);

              // Dify streaming events: message, agent_message, message_end
              if (
                (evt.event === "message" || evt.event === "agent_message") &&
                typeof evt.answer === "string"
              ) {
                const payload = JSON.stringify({ token: evt.answer });
                controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
              } else if (evt.event === "message_end") {
                controller.enqueue(encoder.encode("data: [DONE]\n\n"));
              } else if (evt.event === "error") {
                const payload = JSON.stringify({ error: evt.message || "Unknown error" });
                controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
              }
            } catch {
              // Skip malformed JSON lines
            }
          }
        }

        // Flush remaining buffer
        if (buffer.trim().startsWith("data:")) {
          const jsonStr = buffer.trim().slice(5).trim();
          try {
            const evt = JSON.parse(jsonStr);
            if (
              (evt.event === "message" || evt.event === "agent_message") &&
              typeof evt.answer === "string"
            ) {
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ token: evt.answer })}\n\n`),
              );
            }
          } catch {}
        }

        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      } catch (e) {
        console.error("Stream read error:", e);
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ error: "스트림 읽기 오류" })}\n\n`,
          ),
        );
      } finally {
        controller.close();
      }
    },
    cancel() {
      difyReader.cancel();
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
