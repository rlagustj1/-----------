"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppContent } from "@/components/provider/AppContext";
import { Content, PageLayout } from "@/components/common/PageLayout";
import { PageTitle } from "@/components/common/PageTitle";
import { Cards, FeatureCard } from "@/components/common/FeatureCard";
import Link from "next/link";

export default function Dashboard() {
  const router = useRouter();
  const { user, status } = useAppContent();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  if (status === "loading" || !user) return null;

  return (
    <PageLayout>
      <Content>
        <PageTitle>보고서 작성을 도와드리겠습니다.</PageTitle>

        <Cards>
          <FeatureCard
            variant="outlined"
            color="tertiary"
            icon="edit--outlined"
            title="새 노트 쓰기"
            description={
              <>
                빈 문서에서
                <br />
                바로 작성을 시작합니다.
              </>
            }
            link="/onereport/writing"
          />
          <FeatureCard
            variant="outlined"
            color="tertiary"
            icon="collections_bookmark--outlined"
            title="노트 목록"
            description={
              <>
                작성된 모든 노트를
                <br />
                확인합니다.
              </>
            }
            link="/onereport/history"
          />
          <FeatureCard
            variant="outlined"
            color="tertiary"
            icon="search--outlined"
            title="자료 찾기"
            description={
              <>
                보고서 주제를 추천받고
                <br />
                자료를 수집합니다.
              </>
            }
            link="/onereport/research"
          />
          <FeatureCard
            variant="outlined"
            color="tertiary"
            icon="edit_note--outlined"
            title="첨삭하기"
            description={
              <>
                작성된 글의 논리와 구조를
                <br />
                AI가 검토합니다.
              </>
            }
            link="/onereport/feedback"
          />
        </Cards>

        <Link href="/onereport/persona">
          <mdui-button
            variant="outlined"
            icon="recent_actors--outlined"
            style={{ color: "rgb(var(--mdui-color-tertiary))" }}
          >
            AI 페르소나 설정
          </mdui-button>
        </Link>
      </Content>
    </PageLayout>
  );
}
