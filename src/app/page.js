"use client";

import React from "react";
import { Plus, Search, FileText, Sparkles, Wand2, History, Trash2, UserCog } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAppContent } from "@/components/AppContext";
import styled from "styled-components";
import { ButtonPrimary } from "@/components/styles/SharedStyles";
import { Card, ClickableCard } from "@/components/common/Card";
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

export default function Dashboard() {
  const router = useRouter();
  const {
    persona,
    setPersona,
    recentHistory,
    setRecentHistory,
    setSelectedTopic,
    setInitialContent,
    setDraft,
  } = useAppContent();

  const handleStartWriting = () => {
    setSelectedTopic({ title: "" });
    setInitialContent("");
    setDraft(null); // Clear previous draft
    router.push("/writing");
  };

  const handleOpenDocument = (doc) => {
    setSelectedTopic({ title: doc.title });
    setInitialContent(doc.content || "");
    setDraft(doc.draft || null); // Restore saved draft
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
    <main
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        flex: 1,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 64 }}>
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
// ... (rest of the component)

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
              <div style={{ display: "flex", gap: "8px", alignItems: "center", flex: 1 }}>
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

        {/* <PersonaConfig>
        <SectionTitle>
          <Sparkles size={20} style={{ color: "#ffbd39" }} />
          AI Persona Customizing
        </SectionTitle>
        <p style={{ color: "var(--text-secondary)" }}>
          AI에게 당신의 글쓰기 스타일이나 특정 과목의 요구사항을 학습시키세요.
        </p>
        <ConfigInput
          placeholder='예: "저는 팩트 위주의 간결한 문장을 선호합니다.", "생명과학 보고서 양식에 맞춰줘."'
          value={persona}
          onChange={(e) => setPersona(e.target.value)}
        />
        <div
          style={{
            marginTop: "15px",
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          <ButtonPrimary onClick={() => alert("설정이 저장되었습니다.")}>
            설정 저장
          </ButtonPrimary>
        </div>
      </PersonaConfig> */}
      </div>
    </main>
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
    font-size: 36px;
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

// const PersonaConfig = styled(Card)`
//   padding: 40px;
// `;

// const ConfigInput = styled.textarea`
//   width: 100%;
//   background: rgba(0, 0, 0, 0.2);
//   border: 1px solid var(--surface-border);
//   border-radius: 12px;
//   padding: 15px;
//   color: white;
//   font-family: inherit;
//   font-size: 1rem;
//   margin-top: 20px;
//   resize: vertical;
//   min-height: 100px;
//   outline: none;
//   transition: border-color 0.3s;

//   &:focus {
//     border-color: var(--primary-color);
//   }
// `;
