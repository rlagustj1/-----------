"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

/**
 * 리포트와 연결되지 않은 독립된 '아이디어'(Draft) 목록을 가져옵니다.
 */
export async function getIdeas() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { error: "Unauthorized" };
    const userId = session.user.id;

    const ideas = await prisma.draft.findMany({
      where: {
        userId,
        reportId: null, // 리포트와 연결되지 않은 것만
      },
      orderBy: { createdAt: "desc" },
      include: { outline: { orderBy: { order: "asc" } } },
    });
    return { data: ideas };
  } catch (error) {
    console.error("Error fetching ideas:", error);
    return { error: "Failed to fetch ideas" };
  }
}

/**
 * 새로운 아이디어(독립 Draft)를 생성합니다.
 */
export async function createIdea(ideaData) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { error: "Unauthorized" };
    const userId = session.user.id;

    const {
      title,
      subject,
      outline,
      difficulty,
      estimatedLength,
      evaluationPoints,
      tips,
    } = ideaData;

    const idea = await prisma.draft.create({
      data: {
        userId,
        reportId: null,
        title: title || "제목 없는 아이디어",
        subject: subject || "기타",
        difficulty: difficulty || "중",
        estimatedLength,
        evaluationPoints: evaluationPoints || [],
        tips: tips || [],
        ...(outline && {
          outline: {
            create: outline.map((item, index) => ({
              order: index,
              heading: item.h || item.heading || "",
              content: item.p || item.content || "",
            })),
          },
        }),
      },
      include: { outline: true },
    });

    revalidatePath("/onereport/research");
    return { data: idea };
  } catch (error) {
    console.error("Error creating idea:", error);
    return { error: "Failed to create idea" };
  }
}

/**
 * 아이디어를 삭제합니다.
 */
export async function deleteIdea(ideaId) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { error: "Unauthorized" };
    const userId = session.user.id;

    await prisma.draft.delete({
      where: { id: ideaId, userId, reportId: null },
    });
    revalidatePath("/onereport/research");
    return { success: true };
  } catch (error) {
    console.error("Error deleting idea:", error);
    return { error: "Failed to delete idea" };
  }
}
