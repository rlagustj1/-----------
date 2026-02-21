"use client";

import React from "react";
import { Content, PageLayout } from "@/components/common/PageLayout";
import { PageTitle } from "@/components/common/PageTitle";
import { Cards, FeatureCard } from "@/components/common/FeatureCard";

export default function AssistPage() {
  return (
    <PageLayout>
      <Content>
        <PageTitle>무엇을 도와드릴까요?</PageTitle>

        <Cards>
          <FeatureCard
            variant="outlined"
            color="tertiary"
            icon="emoji_objects--outlined"
            title="과제 도우미"
            description={
              <>
                과제 파일(PDF, 이미지)을 분석하고
                <br />
                질문에 답변해드립니다.
              </>
            }
            link="/oneassist/assignment"
          />

          <FeatureCard
            variant="outlined"
            color="tertiary"
            icon="calculate--outlined"
            title="공학용 계산"
            description={
              <>
                WolframAlpha를 통해
                <br />
                복잡한 수식을 계산합니다.
              </>
            }
            link="/oneassist/calculator"
          />

          <FeatureCard
            variant="outlined"
            color="tertiary"
            icon="ssid_chart--outlined"
            title="그래프 그리기"
            description={
              <>
                Desmos를 사용하여
                <br />
                함수 그래프를 시각화합니다.
              </>
            }
            link="/oneassist/graphing"
          />

          <FeatureCard
            variant="outlined"
            color="tertiary"
            icon="book--outlined"
            title="논문 요약"
            description={
              <>
                학술 논문을 업로드하면
                <br />
                핵심 내용을 요약해줍니다.
              </>
            }
            link="/oneassist/paper"
          />
        </Cards>
      </Content>
    </PageLayout>
  );
}
