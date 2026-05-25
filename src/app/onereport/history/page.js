"use client";

import React, { useState, useEffect } from "react";
import styled from "styled-components";
import { useRouter } from "next/navigation";
import { useAppContent } from "@/components/provider/AppContext";
import {
  getUserReports,
  deleteReport,
  updateReport,
} from "@/app/onereport/_actions/report";
import {
  Search,
  Filter,
  MoreVertical,
  FileText,
  Calendar,
  Clock,
  Trash2,
  BookMarked,
  FolderPen,
} from "lucide-react";
import { ButtonPrimary } from "@/components/styles/SharedStyles";
import { Card } from "@/components/common/Card";
import { alert } from "mdui/functions/alert.js";
import { confirm } from "mdui/functions/confirm.js";



export default function HistoryPage() {
  const router = useRouter();
  const { user, status } = useAppContent();

  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("전체");
  const [editIndex, setEditIndex] = useState(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  useEffect(() => {
    async function fetchHistory() {
      if (status !== "authenticated") return;

      setIsLoading(true);
      const { data } = await getUserReports();
      
      let sharedDocs = [];
      try {
        sharedDocs = JSON.parse(localStorage.getItem("sharedReports") || "[]");
      } catch (e) {
        console.error("Failed to parse sharedReports", e);
      }

      if (data) {
        // 중복 방지 (자신의 문서이면서 sharedDocs에 있는 경우 제거)
        const ownedIds = new Set(data.map(d => d.id));
        const validShared = sharedDocs.filter(d => !ownedIds.has(d.id));
        setHistory([...data, ...validShared]);
      } else {
        setHistory(sharedDocs);
      }
      setIsLoading(false);
    }

    if (status === "authenticated") {
      fetchHistory();
    }
  }, [status]);

  if (status === "loading" || !user || isLoading) return null;

  // 과목(태그) 목록
  const filters = [
    "전체",
    "국어",
    "영어",
    "수학",
    "사회",
    "역사",
    "물리학",
    "화학",
    "생명과학",
    "지구과학",
    "기술/가정",
    "제2외국어",
    "기타",
  ];

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    confirm({
      headline: "삭제 확인",
      description: "정말 이 문서를 삭제하시겠습니까?",
      confirmText: "예",
      cancelText: "아니오",
    })
      .then(async () => {
        const { error, success } = await deleteReport(id);
        if (success) {
          setHistory((prev) => prev.filter((doc) => doc.id !== id));
        } else {
          alert({
            headline: "오류",
            description: error || "삭제에 실패했습니다.",
            confirmText: "확인",
          });
        }
      })
      .catch(() => {});
  };

  const handleEditClick = (e, realIndex) => {
    e.stopPropagation();
    setEditIndex(realIndex);
  };

  const handleChangeSubject = async (newSubject) => {
    if (editIndex === null) return;
    const targetDoc = history[editIndex];
    if (!targetDoc) return;

    const { error, data } = await updateReport(targetDoc.id, {
      subject: newSubject,
    });

    if (data) {
      const newHistory = [...history];
      newHistory[editIndex].subject = newSubject;
      setHistory(newHistory);
      setEditIndex(null);
    } else {
      alert({
        headline: "오류",
        description: error || "과목 변경에 실패했습니다.",
        confirmText: "확인",
      });
    }
  };

  const handleOpen = (doc) => {
    router.push(`/onereport/writing/${doc.id}`);
  };

  // 필터링 및 검색 로직
  const filteredHistory = history.filter((doc) => {
    const matchesSearch = doc.title
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const docSubject = doc.subject || "기타";
    const matchesFilter =
      activeFilter === "전체" ? true : docSubject === activeFilter;

    return matchesSearch && matchesFilter;
  });

  return (
    <PageContainer>
      <Header>
        <h1>내 문서함</h1>
        <SearchBarContainer>
          <Search size={20} style={{ color: "rgb(var(--mdui-color-on-surface-variant))" }} />
          <input
            placeholder="문서 제목 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </SearchBarContainer>
      </Header>

      <FilterSection>
        {filters.map((filter) => (
          <FilterChip
            key={filter}
            $active={activeFilter === filter}
            onClick={() => setActiveFilter(filter)}
          >
            {filter}
          </FilterChip>
        ))}
      </FilterSection>

      {filteredHistory.length > 0 ? (
        <Grid>
          {filteredHistory.map((doc, idx) => {
            return (
              <NotebookCard
                key={doc.id}
                onClick={() => handleOpen(doc)}
              >
                <div className="cover">
                  <div
                    style={{
                      position: "absolute",
                      top: "10px",
                      right: "10px",
                      display: "flex",
                      gap: "5px",
                    }}
                  >
                    {!doc.isShared && (
                      <>
                        <button
                          className="delete-btn"
                          style={{ position: "static" }}
                          onClick={(e) => handleEditClick(e, idx)}
                          title="과목 변경"
                        >
                          <FolderPen size={16} />
                        </button>
                        <button
                          className="delete-btn"
                          style={{ position: "static" }}
                          onClick={(e) => handleDelete(e, doc.id)}
                          title="삭제"
                        >
                          <Trash2 size={16} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
                <div className="content">
                  <h3>
                    {doc.title}{" "}
                    <span
                      style={{
                        background: doc.isShared ? "rgb(var(--mdui-color-tertiary-container))" : "rgb(var(--mdui-color-secondary-container))",
                        padding: "4px 8px",
                        borderRadius: "4px",
                        fontSize: "0.75rem",
                        color: doc.isShared ? "rgb(var(--mdui-color-on-tertiary-container))" : "rgb(var(--mdui-color-on-secondary-container))",
                        marginLeft: "6px",
                        verticalAlign: "middle",
                      }}
                    >
                      {doc.isShared ? "공유됨" : (doc.subject || "기타")}
                    </span>
                  </h3>
                  <div className="meta">
                    <Clock size={14} />
                    <span>{doc.date}</span>
                  </div>
                </div>
              </NotebookCard>
            );
          })}
        </Grid>
      ) : (
        <EmptyState>
          <BookMarked
            size={48}
            style={{ opacity: 0.3, marginBottom: "20px" }}
          />
          <p>저장된 문서가 없습니다.</p>
          <ButtonPrimary
            style={{ marginTop: "20px", display: "inline-flex" }}
            onClick={() => router.push("/")}
          >
            새 노트 작성하기
          </ButtonPrimary>
        </EmptyState>
      )}

      {/* {editIndex !== null && (
        <SubjectModalOverlay onClick={() => setEditIndex(null)}>
          <Card
            style={{
              padding: "40px",
              maxWidth: "500px",
              width: "90%",
              textAlign: "center",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ fontSize: "1.5rem", marginBottom: "10px" }}>
              과목 분류 변경
            </h2>
            <p style={{ color: "var(--text-secondary)" }}>
              이 문서의 분류를 다시 선택하세요.
            </p>
            <SubjectGrid>
              {filters
                .filter((f) => f !== "전체")
                .map((sub) => (
                  <SubjectButton
                    key={sub}
                    $selected={history[editIndex]?.subject === sub}
                    onClick={() => handleChangeSubject(sub)}
                  >
                    {sub}
                  </SubjectButton>
                ))}
            </SubjectGrid>
            <ButtonPrimary
              onClick={() => setEditIndex(null)}
              style={{ marginTop: "10px" }}
            >
              취소
            </ButtonPrimary>
          </Card>
        </SubjectModalOverlay>
      )} */}
    </PageContainer>
  );
}

const PageContainer = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: 40px 20px;
  width: 100%;
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;

  h1 {
    font-size: 2rem;
    font-weight: 500;
  }
`;

const SearchBarContainer = styled.div`
  background: rgb(var(--mdui-color-surface-container));
  border-radius: 24px;
  padding: 10px 20px;
  display: flex;
  align-items: center;
  gap: 10px;
  width: 400px;
  border: 1px solid transparent;
  transition: all 0.2s;

  &:focus-within {
    border-color: rgb(var(--mdui-color-primary));
    background: rgb(var(--mdui-color-surface-container-high));
  }

  input {
    background: transparent;
    border: none;
    color: rgb(var(--mdui-color-on-surface));
    font-size: 1rem;
    flex: 1;
    outline: none;

    &::placeholder {
      color: rgb(var(--mdui-color-on-surface-variant));
    }
  }
`;

const FilterSection = styled.div`
  display: flex;
  gap: 10px;
  margin-bottom: 30px;
  flex-wrap: wrap;
`;

const FilterChip = styled.button`
  background: ${(props) =>
    props.$active ? "rgb(var(--mdui-color-primary-container))" : "rgb(var(--mdui-color-surface-container))"};
  color: ${(props) => (props.$active ? "rgb(var(--mdui-color-on-primary-container))" : "rgb(var(--mdui-color-on-surface-variant))")};
  border: 1px solid ${(props) => (props.$active ? "rgb(var(--mdui-color-primary))" : "transparent")};
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 6px;

  &:hover {
    background: ${(props) =>
      props.$active ? "rgb(var(--mdui-color-primary-container))" : "rgb(var(--mdui-color-surface-container-high))"};
    color: ${(props) => (props.$active ? "rgb(var(--mdui-color-on-primary-container))" : "rgb(var(--mdui-color-on-surface))")};
  }
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 80px 0;
  color: rgb(var(--mdui-color-on-surface-variant));
  grid-column: 1 / -1;

  p {
    margin-top: 10px;
    font-size: 1.1rem;
  }
`;

const NotebookCard = styled.div`
  background: rgb(var(--mdui-color-surface-container-low));
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid rgb(var(--mdui-color-outline-variant));
  transition: all 0.2s;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  position: relative;

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 10px 20px rgba(0, 0, 0, 0.1);
    border-color: rgb(var(--mdui-color-outline));
  }

  .content {
    padding: 20px;
    flex: 1;
    display: flex;
    flex-direction: column;
  }

  h3 {
    font-size: 1.1rem;
    margin-bottom: 8px;
    line-height: 1.4;
    color: rgb(var(--mdui-color-on-surface));
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  .meta {
    font-size: 0.8rem;
    color: rgb(var(--mdui-color-on-surface-variant));
    margin-top: auto;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .delete-btn {
    position: absolute;
    top: 10px;
    right: 10px;
    background: rgb(var(--mdui-color-surface-container-high));
    border: 1px solid rgb(var(--mdui-color-outline-variant));
    color: rgb(var(--mdui-color-on-surface-variant));
    padding: 6px;
    border-radius: 50%;
    cursor: pointer;
    opacity: 0;
    transition: 0.2s;

    &:hover {
      background: rgb(var(--mdui-color-error-container));
      color: rgb(var(--mdui-color-on-error-container));
    }
  }

  &:hover .delete-btn {
    opacity: 1;
  }
`;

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
