"use server";

import { prisma } from "@/lib/prisma";

/**
 * ID를 기반으로 단일 리포트 정보를 가져오는 서버 액션
 * @param {string} id - 리포트 ID
 */
export async function getReportById(id) {
  try {
    if (!id) {
      throw new Error("리포트 ID가 필요합니다.");
    }

    const report = await prisma.report.findUnique({
      where: {
        id: id,
      },
    });

    if (!report) {
      return { error: "존재하지 않는 리포트입니다.", data: null };
    }

    return { error: null, data: report };
  } catch (error) {
    console.error("Error fetching report:", error);
    return { error: "리포트를 불러오는 중 오류가 발생했습니다.", data: null };
  }
}

/**
 * 새로운 빈 리포트를 생성하는 서버 액션
 * @param {string} userId - 사용자 ID
 */
/**
 * 새 리포트를 생성하는 서버 액션
 * @param {string} userId - 사용자 ID
 * @param {object} initialData - 초기 데이터 (title, subject, draft 등, 선택 사항)
 */
export async function createEmptyReport(userId, initialData = {}) {
  try {
    if (!userId) {
      throw new Error("사용자 ID가 필요합니다.");
    }

    const { title, subject, draft } = initialData;

    const newReport = await prisma.report.create({
      data: {
        userId: userId,
        title: title || "제목 없는 문서",
        content: "",
        subject: subject || "기타",
        date: new Date().toLocaleDateString(),
        draft: draft || {},
      },
    });

    return { error: null, data: newReport };
  } catch (error) {
    console.error("Error creating empty report:", error);
    return { error: "새 문서를 생성하는 중 오류가 발생했습니다.", data: null };
  }
}

/**
 * 리포트 내용을 업데이트하는 서버 액션
 * @param {string} id - 리포트 ID
 * @param {object} updates - 업데이트할 필드들 (title, content, subject, draft 등)
 */
export async function updateReport(id, updates) {
  try {
    if (!id) {
      throw new Error("리포트 ID가 필요합니다.");
    }

    const updatedReport = await prisma.report.update({
      where: { id },
      data: updates,
    });

    return { error: null, data: updatedReport };
  } catch (error) {
    console.error("Error updating report:", error);
    return { error: "문서를 저장하는 중 오류가 발생했습니다.", data: null };
  }
}

/**
 * 특정 사용자의 모든 리포트 목록을 가져오는 서버 액션
 * @param {string} userId - 사용자 ID
 */
export async function getUserReports(userId) {
  try {
    if (!userId) {
      throw new Error("사용자 ID가 필요합니다.");
    }

    const reports = await prisma.report.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
    });

    return { error: null, data: reports };
  } catch (error) {
    console.error("Error fetching user reports:", error);
    return {
      error: "문서 목록을 불러오는 중 오류가 발생했습니다.",
      data: null,
    };
  }
}

/**
 * 리포트를 삭제하는 서버 액션
 * @param {string} id - 리포트 ID
 */
export async function deleteReport(id) {
  try {
    if (!id) {
      throw new Error("리포트 ID가 필요합니다.");
    }

    await prisma.report.delete({
      where: { id },
    });

    return { error: null, success: true };
  } catch (error) {
    console.error("Error deleting report:", error);
    return { error: "문서를 삭제하는 중 오류가 발생했습니다.", success: false };
  }
}
