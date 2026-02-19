"use client";

import React, { useState } from "react";
import styled from "styled-components";
import {
  Bot,
  Calculator,
  BarChart2,
  FileText,
  LayoutDashboard,
} from "lucide-react";
import AssignmentHelper from "@/app/oneassist/_components/AssignmentHelper";
import WolframSolver from "@/app/oneassist/_components/WolframSolver";
import DesmosGrapher from "@/app/oneassist/_components/DesmosGrapher";
import PaperSummarizer from "@/app/oneassist/_components/PaperSummarizer";
import { Content, PageLayout } from "@/components/common/PageLayout";
import { PageTitle } from "@/components/common/PageTitle";
import { Cards, FeatureCard } from "@/components/common/FeatureCard";

const Header = styled.div`
  text-align: center;
  margin-bottom: 10px;
  h1 {
    font-size: 2.2rem;
    font-weight: 800;
    background: linear-gradient(135deg, #a29bfe 0%, #6c5ce7 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    margin-bottom: 12px;
    display: inline-flex;
    align-items: center;
    gap: 12px;
  }
  p {
    font-size: 1.05rem;
    color: rgba(255, 255, 255, 0.6);
    max-width: 600px;
    margin: 0 auto;
    line-height: 1.6;
  }
`;

const TabBar = styled.div`
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-bottom: 20px;
  flex-wrap: wrap;
`;

const TabButton = styled.button`
  padding: 12px 20px;
  border-radius: 14px;
  background: ${(props) =>
    props.$active ? props.$activeBg : "rgba(255,255,255,0.03)"};
  border: 1px solid
    ${(props) =>
      props.$active ? props.$activeBorder : "rgba(255,255,255,0.08)"};
  color: ${(props) => (props.$active ? "#fff" : "rgba(255,255,255,0.6)")};
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s;

  &:hover {
    background: ${(props) =>
      props.$active ? props.$activeBg : "rgba(255,255,255,0.06)"};
    transform: translateY(-2px);
  }
`;

const ContentArea = styled.div`
  animation: fadeIn 0.4s ease;
  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;

export default function AssistPage() {
  const [activeTab, setActiveTab] = useState("assignment");

  return (
    <PageLayout>
      <Content>
        <PageTitle>과제 수행을 도와드리겠습니다.</PageTitle>

        <Cards>
          <FeatureCard
            variant="outlined"
            color="tertiary"
            icon="emoji_objects--outlined"
            title="과제 도우미"
            description={
              <>
                작성된 글의 논리와 구조를
                <br />
                AI가 검토합니다.
              </>
            }
            // link="/onereport/feedback"
          />

          <FeatureCard
            variant="outlined"
            color="tertiary"
            icon="calculater--outlined"
            title="공학용 계산"
            description={
              <>
                작성된 글의 논리와 구조를
                <br />
                AI가 검토합니다.
              </>
            }
            // link="/onereport/feedback"
          />

          <FeatureCard
            variant="outlined"
            color="tertiary"
            icon="ssid_chart--outlined"
            title="그래프 그리기"
            description={
              <>
                작성된 글의 논리와 구조를
                <br />
                AI가 검토합니다.
              </>
            }
            link="/onereport/feedback"
          />

          <FeatureCard
            variant="outlined"
            color="tertiary"
            icon="book--outlined"
            title="논문 요약"
            description={
              <>
                작성된 글의 논리와 구조를
                <br />
                AI가 검토합니다.
              </>
            }
            // link="/onereport/feedback"
          />
        </Cards>
      </Content>
    </PageLayout>

    // <PageContainer>
    //   <Header>
    //     <h1>
    //       <Bot size={36} /> One Assist
    //     </h1>
    //     <p>
    //       모든 과제를 위한 올인원 어시스턴트.
    //       <br />
    //       과제 도우미, 공학용 계산기, 그래프, 논문 요약까지 한 곳에서.
    //     </p>
    //   </Header>

    //   <TabBar>
    //     <TabButton
    //       $active={activeTab === "assignment"}
    //       $activeBg="rgba(108, 92, 231, 0.2)"
    //       $activeBorder="#6c5ce7"
    //       onClick={() => setActiveTab("assignment")}
    //     >
    //       <LayoutDashboard size={18} /> 과제 도우미
    //     </TabButton>
    //     <TabButton
    //       $active={activeTab === "wolfram"}
    //       $activeBg="rgba(255, 159, 67, 0.2)"
    //       $activeBorder="#ff9f43"
    //       onClick={() => setActiveTab("wolfram")}
    //     >
    //       <Calculator size={18} /> 수식 해결 (Wolfram)
    //     </TabButton>
    //     <TabButton
    //       $active={activeTab === "desmos"}
    //       $activeBg="rgba(46, 204, 113, 0.2)"
    //       $activeBorder="#2ecc71"
    //       onClick={() => setActiveTab("desmos")}
    //     >
    //       <BarChart2 size={18} /> 그래프 (Desmos)
    //     </TabButton>
    //     <TabButton
    //       $active={activeTab === "paper"}
    //       $activeBg="rgba(0, 206, 201, 0.2)"
    //       $activeBorder="#00cec9"
    //       onClick={() => setActiveTab("paper")}
    //     >
    //       <FileText size={18} /> 논문 요약
    //     </TabButton>
    //   </TabBar>

    //   <ContentArea>
    //     {activeTab === "assignment" && <AssignmentHelper />}
    //     {activeTab === "wolfram" && <WolframSolver />}
    //     {activeTab === "desmos" && <DesmosGrapher />}
    //     {activeTab === "paper" && <PaperSummarizer />}
    //   </ContentArea>
    // </PageContainer>
  );
}
