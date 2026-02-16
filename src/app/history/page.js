"use client";

import React, { useState } from "react";
import styled from "styled-components";
import { useAppContent } from "@/components/AppContext";
import { useRouter } from "next/navigation";
import {
    Search,
    Filter,
    MoreVertical,
    FileText,
    Calendar,
    Clock,
    Trash2,
    BookMarked
} from "lucide-react";
import { ButtonPrimary } from "@/components/styles/SharedStyles";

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
  background: rgba(255, 255, 255, 0.05);
  border-radius: 24px;
  padding: 10px 20px;
  display: flex;
  align-items: center;
  gap: 10px;
  width: 400px;
  border: 1px solid transparent;
  transition: all 0.2s;

  &:focus-within {
    border-color: var(--primary-color);
    background: rgba(255, 255, 255, 0.08);
  }

  input {
    background: transparent;
    border: none;
    color: white;
    font-size: 1rem;
    flex: 1;
    outline: none;

    &::placeholder {
      color: var(--text-secondary);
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
  background: ${props => props.$active ? "rgba(0, 210, 255, 0.2)" : "rgba(255, 255, 255, 0.05)"};
  color: ${props => props.$active ? "#00d2ff" : "var(--text-secondary)"};
  border: 1px solid ${props => props.$active ? "#00d2ff" : "transparent"};
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 6px;

  &:hover {
    background: rgba(0, 210, 255, 0.1);
    color: white;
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
  color: var(--text-secondary);
  grid-column: 1 / -1;

  p {
    margin-top: 10px;
    font-size: 1.1rem;
  }
`;

const NotebookCard = styled.div`
  background: #1e1e1e;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.05);
  transition: all 0.2s;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  height: 280px;
  position: relative;

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 10px 20px rgba(0, 0, 0, 0.2);
    border-color: var(--surface-border);
  }

  .cover {
    height: 120px;
    background: ${props => props.color || "linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)"};
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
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
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  .meta {
    font-size: 0.8rem;
    color: var(--text-secondary);
    margin-top: auto;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .delete-btn {
    position: absolute;
    top: 10px;
    right: 10px;
    background: rgba(0, 0, 0, 0.5);
    border: none;
    color: white;
    padding: 6px;
    border-radius: 50%;
    cursor: pointer;
    opacity: 0;
    transition: 0.2s;

    &:hover {
      background: #ff4d4d;
    }
  }

  &:hover .delete-btn {
    opacity: 1;
  }
`;

// 임의의 커버 색상 생성기
const getCoverColor = (index) => {
    const gradients = [
        "linear-gradient(135deg, #FF9A9E 0%, #FECFEF 99%, #FECFEF 100%)",
        "linear-gradient(120deg, #a1c4fd 0%, #c2e9fb 100%)",
        "linear-gradient(120deg, #84fab0 0%, #8fd3f4 100%)",
        "linear-gradient(120deg, #e0c3fc 0%, #8ec5fc 100%)",
        "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    ];
    return gradients[index % gradients.length];
};

export default function HistoryPage() {
    const router = useRouter();
    const {
        recentHistory,
        setRecentHistory,
        setSelectedTopic,
        setInitialContent,
        setDraft
    } = useAppContent();

    const [searchTerm, setSearchTerm] = useState("");
    const [activeFilter, setActiveFilter] = useState("전체");

    // 과목(태그) 목록 - 실제 데이터에 없으므로 가상으로 분류하거나 추후 확장 가능하도록 함
    const filters = ["전체", "과학", "사회", "역사", "문학", "기타"];

    const handleDelete = (e, index) => {
        e.stopPropagation();
        if (confirm("정말 이 문서를 삭제하시겠습니까?")) {
            const newHistory = [...recentHistory];
            newHistory.splice(index, 1);
            setRecentHistory(newHistory);
        }
    };

    const handleOpen = (doc) => {
        setSelectedTopic({ title: doc.title });
        setInitialContent(doc.content || "");
        setDraft(doc.draft || null);
        router.push("/writing");
    };

    // 필터링 및 검색 로직
    const filteredHistory = recentHistory.filter(doc => {
        const matchesSearch = doc.title.toLowerCase().includes(searchTerm.toLowerCase());
        // 현재는 데이터에 과목 정보가 없으므로 '전체'가 아니면 검색어에 과목명이 포함되었는지 등으로 임시 처리
        // 실제로는 doc.subject가 있어야 함. 여기서는 데모를 위해 '전체'일 때만 다 보여줌.
        // 만약 분류 기능을 원한다면 저장 시 과목을 입력받아야 함.
        // 일단은 검색어 매칭만 수행.
        const matchesFilter = activeFilter === "전체" ? true : doc.title.includes(activeFilter);

        return matchesSearch && matchesFilter;
    });

    return (
        <PageContainer>
            <Header>
                <h1>내 문서함</h1>
                <SearchBarContainer>
                    <Search size={20} color="var(--text-secondary)" />
                    <input
                        placeholder="문서 제목 검색..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </SearchBarContainer>
            </Header>

            <FilterSection>
                {filters.map(filter => (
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
                    {filteredHistory.map((doc, idx) => (
                        <NotebookCard
                            key={idx}
                            onClick={() => handleOpen(doc)}
                            color={getCoverColor(idx)}
                        >
                            <div className="cover">
                                <FileText size={40} color="white" style={{ opacity: 0.8 }} />
                                <button
                                    className="delete-btn"
                                    onClick={(e) => handleDelete(e, idx)}
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                            <div className="content">
                                <h3>{doc.title}</h3>
                                <div className="meta">
                                    <Clock size={14} />
                                    <span>{doc.date}</span>
                                </div>
                            </div>
                        </NotebookCard>
                    ))}
                </Grid>
            ) : (
                <EmptyState>
                    <BookMarked size={48} style={{ opacity: 0.3, marginBottom: "20px" }} />
                    <p>저장된 문서가 없습니다.</p>
                    <ButtonPrimary
                        style={{ marginTop: "20px", display: "inline-flex" }}
                        onClick={() => router.push("/")}
                    >
                        새 노트 작성하기
                    </ButtonPrimary>
                </EmptyState>
            )}
        </PageContainer>
    );
}
