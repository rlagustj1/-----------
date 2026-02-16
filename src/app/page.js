"use client";

import React, { useState } from "react";
import {
  Plus,
  Search,
  FileText,
  Sparkles,
  Wand2,
  History,
  Trash2,
  UserCog,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useAppContent } from "@/components/AppContext";
import styled from "styled-components";
import { ButtonPrimary, ButtonOutline } from "@/components/styles/SharedStyles";
import { Card, ClickableCard } from "@/components/common/Card";
import { SUBJECTS } from "@/lib/constants";
import Link from "next/link";

const ActionCard = ({ icon, title, description, onClick }) => {
  return (
    <ActionCardBox onClick={onClick}>
      <div className="icon">{icon}</div>

      <h3>{title}</h3>
      <p>{description}</p>
    </ActionCardBox>
  );
};

const SubjectModalOverlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(5px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
`;

const SubjectModalContent = styled(Card)`
  padding: 40px;
  width: 90%;
  max-width: 500px;
  text-align: center;
  animation: slideUp 0.3s ease;

  @keyframes slideUp {
    from {
      transform: translateY(20px);
      opacity: 0;
    }
    to {
      transform: translateY(0);
      opacity: 1;
    }
  }
`;

const SubjectGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin: 30px 0;
`;

const SubjectButton = styled.button`
  padding: 15px 0;
  border-radius: 12px;
  border: 1px solid var(--surface-border);
  background: ${(props) =>
    props.$selected ? "rgba(0, 210, 255, 0.1)" : "rgba(255, 255, 255, 0.05)"};
  color: ${(props) => (props.$selected ? "#00d2ff" : "white")};
  border-color: ${(props) =>
    props.$selected ? "#00d2ff" : "var(--surface-border)"};
  cursor: pointer;
  transition: all 0.2s;
  font-weight: 500;

  &:hover {
    background: rgba(0, 210, 255, 0.15);
    border-color: #00d2ff;
  }
`;

const PageWrap = styled.main`
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px 40px 100px;
  position: relative;
  width: 100%;
  flex: 1;
`;

const BGOrb = styled.div`
  position: fixed;
  border-radius: 50%;
  filter: blur(120px);
  opacity: 0.1;
  pointer-events: none;
  z-index: 0;
  &.o1 {
    width: 600px;
    height: 600px;
    background: #6c5ce7;
    top: -200px;
    right: -100px;
  }
  &.o2 {
    width: 400px;
    height: 400px;
    background: #00d2ff;
    bottom: -100px;
    left: -100px;
  }
`;

const ContentArea = styled.div`
  width: 100%;
  max-width: 1200px;
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
`;

export default function Dashboard() {
  const router = useRouter();
  const {
    user,
    status,
    recentHistory,
    setRecentHistory,
    setSelectedTopic,
    setInitialContent,
    setDraft,
  } = useAppContent();

  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState("기타");

  React.useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  if (status === "loading" || !user) return null;

  const handleStartWriting = () => {
    setShowSubjectModal(true);
  };

  const handleConfirmSubject = () => {
    setSelectedTopic({ title: "", subject: selectedSubject });
    setInitialContent("");
    setDraft(null);
    setShowSubjectModal(false);
    router.push("/writing");
  };

  const handleOpenDocument = (doc) => {
    setSelectedTopic({ title: doc.title, subject: doc.subject || "기타" });
    setInitialContent(doc.content || "");
    setDraft(doc.draft || null);
    router.push("/writing");
  };

  const handleDelete = (e, index) => {
    e.stopPropagation();
    if (confirm("정말 삭제하시겠습니까?")) {
      const newHistory = [...recentHistory];
      newHistory.splice(index, 1);
      setRecentHistory(newHistory);
    }
  };

  return (
    <PageWrap>
      <BGOrb className="o1" />
      <BGOrb className="o2" />
      <ContentArea>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 64,
            alignItems: "center",
          }}
        >
          <ActionGrid>
            <ActionCard
              icon={<Plus size={32} color="#00d2ff" />}
              title="새 노트 작성"
              description="빈 문서에서 바로 집필을 시작하세요."
              onClick={handleStartWriting}
            />

            <ActionCard
              icon={<Search size={32} color="#9d50bb" />}
              title="자료 찾기"
              description="Gemini AI로 보고서 주제를 추천받고 자료를 수집하세요."
              onClick={() => {
                setInitialContent("");
                router.push("/research");
              }}
            />

            <ActionCard
              icon={<Wand2 size={32} color="#00f2fe" />}
              title="AI 첨삭하기"
              description="작성된 글의 논리와 문장을 AI가 검토합니다."
              onClick={() => router.push("/feedback")}
            />

            <ActionCard
              icon={<UserCog size={32} color="#ffbd39" />}
              title="AI 페르소나"
              description="AI의 말투와 역할을 설정하여 맞춤형 도움을 받으세요."
              onClick={() => router.push("/persona")}
            />
          </ActionGrid>

          <section
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              alignItems: "center",
            }}
          >
            <SectionTitle>
              <History size={18} />
              최근 문서
            </SectionTitle>

            {recentHistory.map((item, idx) => (
              <HistoryCard key={idx} onClick={() => handleOpenDocument(item)}>
                <div
                  style={{
                    display: "flex",
                    gap: "8px",
                    alignItems: "center",
                    flex: 1,
                  }}
                >
                  <HistoryTitle>{item.title}</HistoryTitle>
                  <HistoryDate>{item.date}</HistoryDate>
                </div>
                <DeleteButton onClick={(e) => handleDelete(e, idx)}>
                  <Trash2 size={14} />
                </DeleteButton>
              </HistoryCard>
            ))}

            <Link href="/history" style={{ opacity: 0.6 }}>
              모두 보기
            </Link>
          </section>

          {showSubjectModal && (
            <SubjectModalOverlay onClick={() => setShowSubjectModal(false)}>
              <SubjectModalContent onClick={(e) => e.stopPropagation()}>
                <h2 style={{ fontSize: "1.5rem", marginBottom: "10px" }}>
                  과목 선택
                </h2>
                <p style={{ color: "var(--text-secondary)" }}>
                  이 문서는 어떤 과목에 해당하나요?
                </p>

                <SubjectGrid>
                  {SUBJECTS.map((sub) => (
                    <SubjectButton
                      key={sub}
                      $selected={selectedSubject === sub}
                      onClick={() => setSelectedSubject(sub)}
                    >
                      {sub}
                    </SubjectButton>
                  ))}
                </SubjectGrid>

                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    justifyContent: "center",
                  }}
                >
                  <ButtonOutline onClick={() => setShowSubjectModal(false)}>
                    취소
                  </ButtonOutline>
                  <ButtonPrimary onClick={handleConfirmSubject}>
                    확인
                  </ButtonPrimary>
                </div>
              </SubjectModalContent>
            </SubjectModalOverlay>
          )}
        </div>
      </ContentArea>
    </PageWrap>
  );
}

const ActionGrid = styled.div`
  display: flex;
  gap: 16px;
`;

const ActionCardBox = styled(ClickableCard)`
      padding: 32px;
      width: 300px;

      h3 {
        font - size: 36px;
      font-weight: 200;
  }

      p {
        color: var(--text-secondary);
      font-size: 14px;
  }
      `;

const SectionTitle = styled.h2`
  display: flex;
  align-items: center;
  gap: 4px;
  font-weight: 500;
`;

const HistoryCard = styled.div`
  cursor: pointer;
  display: flex;
  gap: 8px;
  align-items: center;
  opacity: 0.6;
  transition: opacity 0.2s ease;

  &:hover,
  &:focus-visible {
    opacity: 0.8;
  }

  &:active {
    opacity: 1;
  }
`;

const HistoryTitle = styled.span``;

const HistoryDate = styled.span`
  font-size: 14px;
  opacity: 0.6;
`;

const DeleteButton = styled.button`
  background: transparent;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  padding: 4px;
  opacity: 0;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;

  ${HistoryCard}:hover & {
    opacity: 1;
  }

  &:hover {
    color: #ff4d4d;
    background: rgba(255, 77, 77, 0.1);
  }
`;
