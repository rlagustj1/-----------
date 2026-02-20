"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAppContent } from "@/components/provider/AppContext";
import { createEmptyReport } from "@/app/onereport/_actions/report";
import { Loader2 } from "lucide-react";

export default function WritingIndexPage() {
  const router = useRouter();
  const { user, status } = useAppContent();
  // 생성 요청이 이미 진행 중인지 추적 — 탭 전환 등으로 effect가 재실행돼도 중복 생성 방지
  const isCreating = useRef(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
      return;
    }

    if (status !== "authenticated" || !user?.id) return;

    // 이미 생성 중이면 무시
    if (isCreating.current) return;
    isCreating.current = true;

    async function createAndRedirect() {
      const { error, data: newReport } = await createEmptyReport(user.id);

      if (newReport) {
        router.replace(`/onereport/writing/${newReport.id}`);
      } else {
        console.error("새 문서 생성 실패:", error);
        isCreating.current = false; // 실패 시에만 재시도 허용
        router.replace("/onereport");
      }
    }

    createAndRedirect();
  }, [status, user, router]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "60vh",
        gap: "16px",
        color: "var(--text-secondary)",
      }}
    >
      <Loader2
        size={40}
        style={{
          color: "var(--primary-color)",
          /* animation: "spin 1s linear infinite", */
        }}
      />
      <p>새 문서를 준비하는 중...</p>
    </div>
  );
}
