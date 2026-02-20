"use client";

import React, { useEffect } from "react";
import styled, { keyframes } from "styled-components";
import { useRouter } from "next/navigation";
import { PageLayout, Content } from "@/components/common/PageLayout";
import { PageTitle } from "@/components/common/PageTitle";
import Search from "@/components/common/Search";
import { FolderOpen, Trash2, Clock } from "lucide-react";
import {
  saveConceptSession,
  getConceptSessions,
  deleteConceptSession,
} from "./_actions/concept";
import { useAppContent } from "@/components/provider/AppContext";
import { snackbar } from "mdui/functions/snackbar.js";
import { confirm } from "mdui/functions/confirm.js";

const fadeIn = keyframes`
  from { opacity: 0; transform: translateY(12px); }
  to   { opacity: 1; transform: translateY(0); }
`;

const HistorySection = styled.div`
  width: 100%;
  max-width: 720px;
  /* animation: ${fadeIn} 0.5s ease 0.2s both; */
`;

const HistoryHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  color: rgba(255, 255, 255, 0.4);
  font-size: 0.8rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  margin-bottom: 8px;
  margin-left: 8px;
`;

const SessionCard = styled("mdui-card")`
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 8px 16px;
  margin-bottom: 12px;
  cursor: pointer;

  .sc-body {
    flex: 1;
    min-width: 0;
    display: flex;
    gap: 8px;
    align-items: center;
  }

  .sc-title {
    font-size: 15px;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.9);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sc-meta {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 12px;
    color: rgba(255, 255, 255, 0.4);
  }

  .sc-delete {
    padding: 10px;
    border-radius: 10px;
    background: transparent;
    border: none;
    color: rgba(255, 255, 255, 0.2);
    cursor: pointer;
    transition: all 0.2s;
    display: flex;
    align-items: center;
    flex-shrink: 0;
    &:hover {
      color: #ff7675;
      background: rgba(255, 118, 117, 0.1);
    }
  }

  .sc-badge {
    padding: 3px 8px;
    border-radius: 6px;
    font-size: 0.65rem;
    font-weight: 600;
    background: rgba(0, 206, 201, 0.1);
    color: #00cec9;
    border: 1px solid rgba(0, 206, 201, 0.15);
  }
`;

// Page level state instead of global store
export default function ConceptLandingPage() {
  const router = useRouter();
  const { user } = useAppContent();
  const [savedSessions, setSavedSessions] = React.useState([]);
  const [isLoading, setIsLoading] = React.useState(false);

  useEffect(() => {
    if (user?.id) {
      getConceptSessions(user.id).then(({ data }) => {
        if (data) setSavedSessions(data);
      });
    }
  }, [user?.id]);

  const handleSearch = async (text) => {
    if (!text.trim()) return;
    if (!user?.id) {
      snackbar({ message: "로그인 후 이용할 수 있습니다." });
      return;
    }

    const targetConcept = text.trim();
    setIsLoading(true);

    const initialData = {
      concept: targetConcept,
      definition: "",
      messageCount: 0,
      hasGraph: false,
      snapshot: {
        conceptInput: targetConcept,
        curation: null,
        messages: [],
        graphData: null,
        neuralLinks: null,
      },
    };

    try {
      const { data } = await saveConceptSession(user.id, initialData);
      if (data) {
        // We don't need to refresh the list here because we are redirecting
        router.push(`/oneconcept/${data.id}`);
      } else {
        setIsLoading(false);
        snackbar({ message: "세션 생성에 실패했습니다." });
      }
    } catch (err) {
      console.error(err);
      setIsLoading(false);
      snackbar({ message: "오류가 발생했습니다." });
    }
  };

  const handleDelete = async (e, sessionId) => {
    e.stopPropagation();
    if (!user?.id) return;

    confirm({
      headline: "삭제 확인",
      description: "이 세션을 삭제하시겠습니까?",
      confirmText: "삭제",
      cancelText: "취소",
    })
      .then(async () => {
        const { success } = await deleteConceptSession(sessionId, user.id);
        if (success) {
          const { data } = await getConceptSessions(user.id);
          if (data) setSavedSessions(data);
          snackbar({ message: "세션이 삭제되었습니다" });
        }
      })
      .catch(() => {});
  };

  const formatDate = (iso) => {
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return "";
      const now = new Date();
      const diff = now - d;
      if (diff < 60000) return "방금 전";
      if (diff < 3600000) return `${Math.floor(diff / 60000)}분 전`;
      if (diff < 86400000) return `${Math.floor(diff / 3600000)}시간 전`;
      if (diff < 604800000) return `${Math.floor(diff / 86400000)}일 전`;
      return d.toLocaleDateString("ko-KR", { month: "short", day: "numeric" });
    } catch {
      return "";
    }
  };

  return (
    <PageLayout>
      <Content>
        <PageTitle>개념 이해를 도와드리겠습니다.</PageTitle>

        <Search
          placeholder="예: Jacobian Matrix, 미분방정식, 양자역학..."
          onSearch={handleSearch}
        />

        {savedSessions.length > 0 && (
          <HistorySection>
            <HistoryHeader>저장된 세션</HistoryHeader>
            {savedSessions.map((session, i) => (
              <SessionCard
                key={session.id}
                $i={i}
                onClick={() => router.push(`/oneconcept/${session.id}`)}
                clickable
              >
                <div className="sc-body">
                  <div className="sc-title">{session.concept}</div>
                  <div className="sc-meta">
                    {session.hasGraph && (
                      <span className="sc-badge">그래프 있음</span>
                    )}

                    <span>
                      {formatDate(session.updatedAt || session.savedAt)}
                    </span>
                  </div>
                </div>

                <button
                  className="sc-delete"
                  onClick={(e) => handleDelete(e, session.id)}
                  title="삭제"
                >
                  <Trash2 size={16} />
                </button>
              </SessionCard>
            ))}
          </HistorySection>
        )}
      </Content>
    </PageLayout>
  );
}
