"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

/**
 * 사용자의 모든 학습 세션 목록을 가져옵니다.
 */
export async function getConceptSessions() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { error: "Unauthorized" };
    const userId = session.user.id;

    const sessions = await prisma.conceptSession.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
    });
    return { data: sessions };
  } catch (error) {
    console.error("Error fetching concept sessions:", error);
    return { error: "Failed to fetch sessions" };
  }
}

/**
 * 학습 세션을 저장하거나 업데이트합니다.
 */
export async function saveConceptSession(sessionData) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { error: "Unauthorized" };
    const userId = session.user.id;

    const { id, concept, definition, messageCount, hasGraph, snapshot } =
      sessionData;

    let conceptSession;
    if (id) {
      conceptSession = await prisma.conceptSession.update({
        where: { id },
        data: {
          concept,
          definition,
          messageCount,
          hasGraph,
          snapshot,
        },
      });
    } else {
      conceptSession = await prisma.conceptSession.create({
        data: {
          userId,
          concept,
          definition,
          messageCount,
          hasGraph,
          snapshot,
        },
      });
    }

    // revalidatePath는 제거 — 세션 저장 시 호출하면 /oneconcept/[id] 페이지의
    // 클라이언트 상태가 리셋되어 파인만 결과 등이 사라지는 버그 발생
    return { data: conceptSession };
  } catch (error) {
    console.error("Error saving concept session:", error);
    return { error: "Failed to save session" };
  }
}

/**
 * 특정 ID의 학습 세션을 가져옵니다.
 */
export async function getConceptSessionById(sessionId) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { error: "Unauthorized" };
    const userId = session.user.id;

    if (!sessionId) return { error: "Missing required fields" };
    const conceptSession = await prisma.conceptSession.findFirst({
      where: { id: sessionId, userId },
    });
    return { data: conceptSession };
  } catch (error) {
    console.error("Error fetching session by ID:", error);
    return { error: "Failed to fetch session" };
  }
}

/**
 * 학습 세션을 삭제합니다.
 */
export async function deleteConceptSession(sessionId) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { error: "Unauthorized" };
    const userId = session.user.id;

    if (!sessionId) return { error: "Missing required fields" };
    await prisma.conceptSession.delete({
      where: { id: sessionId, userId },
    });
    revalidatePath("/oneconcept");
    return { success: true };
  } catch (error) {
    console.error("Error deleting concept session:", error);
    return { error: "Failed to delete session" };
  }
}

/**
 * Neural Link 기능을 위해 과거 학습한 개념 목록만 간단히 가져옵니다.
 */
export async function getPastConcepts() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { error: "Unauthorized" };
    const userId = session.user.id;

    const concepts = await prisma.conceptSession.findMany({
      where: { userId },
      select: {
        concept: true,
        definition: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: "desc" },
    });
    return { data: concepts };
  } catch (error) {
    console.error("Error fetching past concepts:", error);
    return { error: "Failed to fetch past concepts" };
  }
}
