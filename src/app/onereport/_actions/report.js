"use server";

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

/**
 * ID를 기반으로 단일 리포트(+ Draft, DraftOutlineItem 포함) 정보를 가져오는 서버 액션
 * @param {string} id - 리포트 ID
 */
export async function getReportById(id) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { error: "Unauthorized" };

    if (!id) {
      throw new Error("리포트 ID가 필요합니다.");
    }

    const report = await prisma.report.findUnique({
      where: { id },
      include: {
        draft: {
          include: {
            outline: { orderBy: { order: "asc" } },
          },
        },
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
 * 새 리포트를 생성하는 서버 액션
 * @param {object} initialData - 초기 데이터 (title, subject, draft 등, 선택 사항)
 *   draft 구조: { title, difficulty, estimatedLength, evaluationPoints, tips, outline: [{h, p}] }
 */
export async function createEmptyReport(initialData = {}) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { error: "Unauthorized" };
    const userId = session.user.id;

    const { title, subject, draft } = initialData;

    const emptyContent = JSON.stringify({
      root: {
        children: [
          {
            children: [],
            direction: null,
            format: "",
            indent: 0,
            type: "paragraph",
            version: 1,
          },
        ],
        direction: null,
        format: "",
        indent: 0,
        type: "root",
        version: 1,
      },
    });
    const newReport = await prisma.report.create({
      data: {
        userId,
        title: title || "제목 없는 문서",
        content: emptyContent,
        subject: subject || "기타",
        date: new Date().toLocaleDateString(),
        // draft가 있으면 중첩 생성
        ...(draft && {
          draft: {
            create: {
              userId,
              title: draft.title || title || "제목 없는 문서",
              difficulty: draft.difficulty || "중",
              estimatedLength: draft.estimatedLength || null,
              evaluationPoints: draft.evaluationPoints || [],
              tips: draft.tips || [],
              outline: {
                create: (draft.outline || []).map((item, idx) => ({
                  order: idx,
                  heading: item.h || "",
                  content: item.p || "",
                })),
              },
            },
          },
        }),
      },
      include: {
        draft: {
          include: {
            outline: true,
          },
        },
      },
    });

    return { error: null, data: newReport };
  } catch (error) {
    console.error("Error creating empty report:", error);
    return { error: "새 문서를 생성하는 중 오류가 발생했습니다.", data: null };
  }
}

/**
 * 리포트 기본 정보(title, content, subject 등)를 업데이트하는 서버 액션
 * draft 업데이트는 별도 upsertDraft 사용
 * @param {string} id - 리포트 ID
 * @param {object} updates - 업데이트할 필드들 (title, content, subject, date 등)
 */
export async function updateReport(id, updates) {
  try {
    if (!id) {
      throw new Error("리포트 ID가 필요합니다.");
    }

    // draft, comments는 별도 액션으로 처리 — 실수로 포함됐을 경우 제거
    // comments는 Yjs 실시간 맵에서만 관리되며 DB에 저장되지 않음
    const { draft: _draft, comments: _comments, ...safeUpdates } = updates;

    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { error: "Unauthorized" };
    const userId = session.user.id;

    let updatedReport = null;
    let retries = 3;
    while (retries > 0) {
      try {
        // 문서 ID를 기준으로 업데이트를 수행하여 협업 중인 비소유자의 자동/수동 저장도 허용합니다.
        updatedReport = await prisma.report.update({
          where: { id },
          data: safeUpdates,
        });
        break; // Success
      } catch (e) {
        if (e.message && e.message.includes("Record has changed since last read")) {
          retries -= 1;
          if (retries === 0) throw e;
          // Wait a random short duration before retrying to prevent stampede
          await new Promise((res) => setTimeout(res, Math.random() * 500 + 100));
        } else {
          throw e; // Throw other errors immediately
        }
      }
    }

    return { error: null, data: updatedReport };
  } catch (error) {
    if (error.message && error.message.includes("Record has changed since last read")) {
      // Ignore final failure of concurrent saves as other clients are already saving it
      console.warn(`[Concurrency] Ignored concurrent save for report ${id}`);
      return { error: null, data: null };
    }
    console.error("Error updating report:", error);
    return { error: "문서를 저장하는 중 오류가 발생했습니다.", data: null };
  }
}

/**
 * Draft를 생성하거나 교체하는 서버 액션
 * 기존 draft를 삭제하고 새로 생성합니다 (atomic upsert를 Prisma가 지원하지 않으므로).
 * @param {string} reportId - 연결할 Report ID
 * @param {object} draftData - generateDraft() 반환 구조
 */
export async function upsertDraft(reportId, draftData) {
  try {
    if (!reportId) throw new Error("리포트 ID가 필요합니다.");
    if (!draftData) throw new Error("드래프트 데이터가 필요합니다.");

    const {
      title,
      difficulty = "중",
      estimatedLength,
      evaluationPoints = [],
      tips = [],
      outline = [],
    } = draftData;

    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { error: "Unauthorized" };
    const userId = session.user.id;

    // 기존 draft 확인 — userId 포함하여 소유권 검증
    const existing = await prisma.draft.findFirst({
      where: { reportId, userId },
      include: { report: true },
    });

    if (existing) {
      await prisma.draft.delete({ where: { id: existing.id } });
    } else {
      // 신규 생성이면 리포트가 존재하는지 확인
      const report = await prisma.report.findUnique({
        where: { id: reportId },
        select: { id: true },
      });
      if (!report) throw new Error("리포트를 찾을 수 없습니다.");
    }

    const draft = await prisma.draft.create({
      data: {
        userId,
        reportId,
        title: title || "제목 없는 문서",
        difficulty,
        estimatedLength: estimatedLength || null,
        evaluationPoints,
        tips,
        outline: {
          create: outline.map((item, idx) => ({
            order: idx,
            heading: item.h || "",
            content: item.p || "",
          })),
        },
      },
      include: {
        outline: { orderBy: { order: "asc" } },
      },
    });

    return { error: null, data: draft };
  } catch (error) {
    console.error("Error upserting draft:", error);
    return { error: "드래프트를 저장하는 중 오류가 발생했습니다.", data: null };
  }
}

/**
 * 특정 사용자의 모든 리포트 목록을 가져오는 서버 액션
 */
export async function getUserReports() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { error: "Unauthorized" };
    const userId = session.user.id;

    const reports = await prisma.report.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      include: {
        draft: { select: { title: true, difficulty: true } },
      },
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
 * 리포트를 삭제하는 서버 액션 (연결된 Draft, DraftOutlineItem도 Cascade 삭제됨)
 * @param {string} id - 리포트 ID
 */
export async function deleteReport(id) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { error: "Unauthorized" };
    const userId = session.user.id;

    if (!id) {
      throw new Error("리포트 ID가 필요합니다.");
    }

    await prisma.report.delete({ where: { id, userId } });

    return { error: null, success: true };
  } catch (error) {
    console.error("Error deleting report:", error);
    return { error: "문서를 삭제하는 중 오류가 발생했습니다.", success: false };
  }
}

/**
 * 수동 저장 시 과거 상태를 스냅샷으로 남기는 리비전 생성 액션
 */
export async function saveReportRevision(reportId, content) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { error: "Unauthorized" };

    if (!reportId || !content) return { error: "필수 데이터 누락" };

    const revision = await prisma.reportRevision.create({
      data: {
        reportId,
        content,
      },
    });
    return { error: null, data: revision };
  } catch (error) {
    console.error("Error saving revision:", error);
    return { error: "수정 로그 저장 실패", data: null };
  }
}

/**
 * 리포트의 전체 수정 로그 목록을 최신순으로 가져오는 액션
 */
export async function getReportRevisions(reportId) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { error: "Unauthorized" };

    if (!reportId) return { error: "리포트 ID 필요" };

    const revisions = await prisma.reportRevision.findMany({
      where: { reportId },
      orderBy: { createdAt: "desc" },
    });
    return { error: null, data: revisions };
  } catch (error) {
    console.error("Error fetching revisions:", error);
    return { error: "수정 로그 불러오기 실패", data: null };
  }
}
