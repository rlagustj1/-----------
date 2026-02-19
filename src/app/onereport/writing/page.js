"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppContent } from "@/components/provider/AppContext";
import { createEmptyReport } from "@/app/onereport/_actions/report";
import { Loader2 } from "lucide-react";

// FIXME 탭을 바꿔서 페이지가 다시 포커스될 때마다 로딩을 다시 하는 미친 문제가 있음

export default function WritingIndexPage() {
  const router = useRouter();
  const { user, status } = useAppContent();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
      return;
    }

    if (status !== "authenticated" || !user?.id) return;

    async function createAndRedirect() {
      const { error, data: newReport } = await createEmptyReport(user.id);

      if (newReport) {
        router.replace(`/onereport/writing/${newReport.id}`);
      } else {
        console.error("새 문서 생성 실패:", error);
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
          animation: "spin 1s linear infinite",
        }}
      />
      <p>새 문서를 준비하는 중...</p>
    </div>
  );
}
