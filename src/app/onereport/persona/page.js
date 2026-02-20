"use client";

import React, { useState } from "react";
import { UserCog, Save, Sparkles, CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAppContent } from "@/components/provider/AppContext";
import { updateUserPersona } from "@/app/onereport/_actions/user";
import styled from "styled-components";
import { ButtonPrimary, ButtonOutline } from "@/components/styles/SharedStyles";
import { Card } from "@/components/common/Card";
import { alert } from "mdui/functions/alert.js";
import { snackbar } from "mdui/functions/snackbar.js";

const PageContainer = styled.div`
  max-width: 800px;
  margin: 0 auto;
  padding: 40px 20px;
`;

const Header = styled.div`
  text-align: center;
  margin-bottom: 40px;

  h1 {
    font-size: 2rem;
    margin-bottom: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
  }

  p {
    color: var(--text-secondary);
    font-size: 1.1rem;
  }
`;

const ConfigSection = styled(Card)`
  padding: 40px;
  margin-bottom: 30px;
`;

const TextArea = styled.textarea`
  width: 100%;
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid var(--surface-border);
  border-radius: 12px;
  padding: 20px;
  color: white;
  font-family: inherit;
  font-size: 1rem;
  line-height: 1.6;
  min-height: 150px;
  resize: vertical;
  outline: none;
  transition: border-color 0.2s;
  margin-top: 15px;

  &:focus {
    border-color: var(--primary-color);
  }

  &::placeholder {
    color: var(--text-secondary);
    opacity: 0.5;
  }
`;

const PresetGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 15px;
  margin-top: 30px;
`;

const PresetCard = styled.div`
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--surface-border);
  border-radius: 12px;
  padding: 20px;
  cursor: pointer;
  transition: all 0.2s;
  position: relative;

  &:hover {
    background: rgba(255, 255, 255, 0.08);
    border-color: var(--primary-color);
    transform: translateY(-2px);
  }

  h3 {
    font-size: 1rem;
    margin-bottom: 8px;
    color: var(--primary-color);
  }

  p {
    font-size: 0.85rem;
    color: var(--text-secondary);
  }
`;

const personaPresets = [
  {
    title: "논리적인 분석가",
    description: "사실과 데이터에 기반하여 냉철하게 분석하고 비판합니다.",
    prompt:
      "당신은 논리적이고 비판적인 분석가입니다. 주관적인 감정보다는 객관적인 데이터와 사실 관계를 중시하며, 논리의 비약이 없는지 꼼꼼하게 따져주세요.",
  },
  {
    title: "친절한 멘토",
    description:
      "학생이 쉽게 이해할 수 있도록 부드럽고 격려하는 어조로 설명합니다.",
    prompt:
      "당신은 친절하고 인내심 많은 멘토입니다. 어려운 개념도 쉬운 비유를 들어 설명하고, 항상 격려하는 말투로 동기 부여를 해주세요.",
  },
  {
    title: "창의적인 에세이스트",
    description: "풍부한 표현력과 은유를 사용하여 감성적인 글을 씁니다.",
    prompt:
      "당신은 감수성이 풍부한 에세이스트입니다. 다채로운 어휘와 은유적인 표현을 사용하여 글을 아름답고 호소력 있게 다듬어주세요.",
  },
];

export default function PersonaPage() {
  const router = useRouter();
  const { user, status, persona, setPersona } = useAppContent();
  const [currentInput, setCurrentInput] = useState(persona || "");

  React.useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  if (status === "loading" || !user) return null;

  const handleSave = async () => {
    if (!user?.id) return;

    // 1. AppContext State 업데이트 (즉시 반영)
    setPersona(currentInput);

    // 2. DB 저장
    const { error } = await updateUserPersona(user.id, currentInput);

    if (error) {
      alert({
        headline: "오류",
        description: "저장 중 오류가 발생했습니다: " + error,
        confirmText: "확인",
      });
    } else {
      snackbar({ message: "AI 페르소나가 설정되었습니다!" });
      router.push("/");
    }
  };

  return (
    <PageContainer>
      <Header>
        <h1>
          <UserCog size={36} color="#ffbd39" />
          AI 페르소나 설정
        </h1>
        <p>AI가 어떤 역할을 맡아주길 원하시나요?</p>
      </Header>

      <ConfigSection>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            marginBottom: "10px",
          }}
        >
          <Sparkles size={20} color="var(--primary-color)" />
          <h2 style={{ fontSize: "1.2rem" }}>페르소나 프롬프트</h2>
        </div>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem" }}>
          AI에게 구체적인 역할이나 말투를 주문하세요. 빈칸으로 두면 기본 AI
          모드로 동작합니다.
        </p>

        <TextArea
          value={currentInput}
          onChange={(e) => setCurrentInput(e.target.value)}
          placeholder="예: 초등학생도 이해할 수 있게 쉽게 설명해줘. / 보고서 형식에 맞춰 딱딱하게 말해줘."
        />

        <div style={{ marginTop: "30px" }}>
          <h3
            style={{
              fontSize: "1rem",
              marginBottom: "15px",
              color: "var(--text-secondary)",
            }}
          >
            추천 페르소나
          </h3>
          <PresetGrid>
            {personaPresets.map((preset, idx) => (
              <PresetCard
                key={idx}
                onClick={() => setCurrentInput(preset.prompt)}
              >
                <h3>{preset.title}</h3>
                <p>{preset.description}</p>
              </PresetCard>
            ))}
          </PresetGrid>
        </div>
      </ConfigSection>

      <div style={{ display: "flex", justifyContent: "center", gap: "20px" }}>
        <ButtonOutline
          onClick={() => router.push("/")}
          style={{ width: "150px" }}
        >
          취소
        </ButtonOutline>
        <ButtonPrimary onClick={handleSave} style={{ width: "200px" }}>
          <Save size={18} />
          설정 저장하기
        </ButtonPrimary>
      </div>
    </PageContainer>
  );
}
