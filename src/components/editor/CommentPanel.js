"use client";

/**
 * CommentPanel — 주석 목록 사이드바 컴포넌트 (MDUI 스타일)
 *
 * props:
 *  - comments: Comment[]         — 주석 데이터 배열
 *  - activeCommentId: string|null — 에디터 커서가 위치한 주석 ID
 *  - onResolve(commentId): void  — 주석 해결 처리
 *  - onDelete(commentId): void   — 주석 삭제
 *  - onCommentClick(commentId)   — 주석 클릭 시 에디터 해당 위치로 스크롤
 *
 * Comment 데이터 형태:
 *  { id, selectedText, body, authorName, createdAt, isResolved }
 */

import React, { useState, useRef, useEffect } from "react";
import styled from "styled-components";
import { MessageSquare, Check, Trash2, ChevronDown, ChevronUp, X } from "lucide-react";

export default function CommentPanel({
  comments = [],
  activeCommentId = null,
  onResolve,
  onDelete,
  onCommentClick,
  onAddCommentBody,
  onClose,
}) {
  const pendingComments = comments.filter((c) => !c.isResolved);
  const resolvedComments = comments.filter((c) => c.isResolved);
  const [showResolved, setShowResolved] = useState(false);

  return (
    <PanelRoot>
      <PanelHeader>
        <MessageSquare size={16} />
        <span>주석</span>
        <CountBadge>{pendingComments.length}</CountBadge>
        {onClose && (
          <mdui-button-icon
            icon="close"
            onClick={onClose}
            style={{ marginLeft: "auto", marginRight: "-8px" }}
          >
            <X size={18} />
          </mdui-button-icon>
        )}
      </PanelHeader>

      {pendingComments.length === 0 && (
        <EmptyState>
          <MessageSquare size={32} style={{ opacity: 0.3 }} />
          <p>주석이 없습니다.<br />텍스트를 선택하고 주석 버튼을 클릭하세요.</p>
        </EmptyState>
      )}

      <CommentList>
        {pendingComments.map((comment) => (
          <CommentCard
            key={comment.id}
            comment={comment}
            isActive={comment.id === activeCommentId}
            onResolve={onResolve}
            onDelete={onDelete}
            onCardClick={onCommentClick}
            onAddBody={onAddCommentBody}
          />
        ))}
      </CommentList>

      {resolvedComments.length > 0 && (
        <>
          <ResolvedToggle onClick={() => setShowResolved((v) => !v)}>
            {showResolved ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            해결된 주석 {resolvedComments.length}개
          </ResolvedToggle>
          {showResolved && (
            <CommentList>
              {resolvedComments.map((comment) => (
                <CommentCard
                  key={comment.id}
                  comment={comment}
                  isActive={comment.id === activeCommentId}
                  isResolved
                  onDelete={onDelete}
                  onCardClick={onCommentClick}
                />
              ))}
            </CommentList>
          )}
        </>
      )}
    </PanelRoot>
  );
}

// ── 개별 주석 카드 ────────────────────────────────────
function CommentCard({ comment, isActive, isResolved, onResolve, onDelete, onCardClick, onAddBody }) {
  const [replyText, setReplyText] = useState(comment.body || "");
  const [isEditing, setIsEditing] = useState(!comment.body);
  const textFieldRef = useRef(null);

  useEffect(() => {
    if (isEditing && textFieldRef.current) {
      // mdui-text-field 포커스 지연
      setTimeout(() => {
        textFieldRef.current.focus();
      }, 50);
    }
  }, [isEditing]);

  const handleSaveBody = () => {
    if (!replyText.trim()) return;
    if (onAddBody) onAddBody(comment.id, replyText.trim());
    setIsEditing(false);
  };

  return (
    <CardRoot
      $isActive={isActive}
      $isResolved={isResolved}
      onClick={() => onCardClick && onCardClick(comment.id)}
    >
      {/* 선택된 텍스트 미리보기 */}
      <SelectedTextPreview>"{comment.selectedText}"</SelectedTextPreview>

      {/* 주석 본문 (편집 중이 아닐 때만 표시) */}
      {!isEditing && (
        <CommentBody>
          {comment.body || <span style={{ opacity: 0.4 }}>(내용을 입력해주세요)</span>}
        </CommentBody>
      )}

      <CardMeta>
        <AuthorName>{comment.authorName}</AuthorName>
        <TimeLabel>{formatTime(comment.createdAt)}</TimeLabel>
      </CardMeta>

      {!isResolved && (
        <CardActions onClick={(e) => e.stopPropagation()}>
          {/* 본문 입력 토글 */}
          {!isEditing ? (
            <mdui-button-icon
              icon="edit--outlined"
              title="주석 수정"
              onClick={() => setIsEditing(true)}
              style={{ fontSize: "14px" }}
            ></mdui-button-icon>
          ) : (
            <ReplyArea>
              <mdui-text-field
                ref={textFieldRef}
                value={replyText}
                onInput={(e) => setReplyText(e.target.value)}
                placeholder="어떤 부분을 수정할까요?"
                variant="outlined"
                rows={2}
                style={{ fontSize: "0.8rem" }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSaveBody();
                  }
                }}
              ></mdui-text-field>
              <div style={{ display: "flex", gap: 4, justifyContent: "flex-end" }}>
                <mdui-button variant="text" size="small" onClick={() => {
                  setIsEditing(false);
                  setReplyText(comment.body || ""); // 취소 시 원래 내용으로 복구
                }}>
                  취소
                </mdui-button>
                <mdui-button variant="tonal" size="small" onClick={handleSaveBody}>
                  저장
                </mdui-button>
              </div>
            </ReplyArea>
          )}

          {/* 해결 처리 */}
          {onResolve && !isEditing && (
            <mdui-button-icon
              icon="check_circle--outlined"
              title="해결됨으로 표시"
              onClick={() => onResolve(comment.id)}
            ></mdui-button-icon>
          )}

          {/* 삭제 */}
          {onDelete && !isEditing && (
            <mdui-button-icon
              icon="delete--outlined"
              title="주석 삭제"
              onClick={() => onDelete(comment.id)}
            ></mdui-button-icon>
          )}
        </CardActions>
      )}

      {isResolved && onDelete && (
        <CardActions onClick={(e) => e.stopPropagation()}>
          <mdui-button-icon
            icon="delete--outlined"
            title="주석 삭제"
            onClick={() => onDelete(comment.id)}
          ></mdui-button-icon>
        </CardActions>
      )}
    </CardRoot>
  );
}

// ── 시간 포맷 ─────────────────────────────────────────
function formatTime(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now - date;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "방금";
  if (diffMin < 60) return `${diffMin}분 전`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}시간 전`;
  return date.toLocaleDateString("ko-KR", { month: "short", day: "numeric" });
}

// ── Styled Components ─────────────────────────────────
const PanelRoot = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
`;

const PanelHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  font-weight: 600;
  font-size: 0.9rem;
  color: rgb(var(--mdui-color-on-surface));
  border-bottom: 1px solid rgb(var(--mdui-color-outline-variant));
  flex-shrink: 0;
`;

const CountBadge = styled.span`
  background: rgb(var(--mdui-color-primary));
  color: rgb(var(--mdui-color-on-primary));
  border-radius: 99px;
  padding: 2px 7px;
  font-size: 0.75rem;
  font-weight: 700;
  margin-left: 8px;
`;

const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 40px 20px;
  color: rgb(var(--mdui-color-on-surface-variant));
  font-size: 0.85rem;
  text-align: center;
  line-height: 1.5;
`;

const CommentList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  overflow-y: auto;
  flex: 1;
`;

const CardRoot = styled.div`
  background: ${({ $isActive }) =>
    $isActive
      ? "rgb(var(--mdui-color-primary-container))"
      : "rgb(var(--mdui-color-surface-container))"};
  border: 1px solid ${({ $isActive }) =>
    $isActive
      ? "rgb(var(--mdui-color-primary))"
      : "rgb(var(--mdui-color-outline-variant))"};
  border-radius: 12px;
  padding: 12px;
  cursor: pointer;
  transition: all 0.15s;
  opacity: ${({ $isResolved }) => ($isResolved ? 0.55 : 1)};
  display: flex;
  flex-direction: column;
  gap: 8px;

  &:hover {
    border-color: rgb(var(--mdui-color-primary));
    background: rgb(var(--mdui-color-surface-container-high));
  }
`;

const SelectedTextPreview = styled.div`
  font-size: 0.8rem;
  color: rgb(var(--mdui-color-on-surface-variant));
  background: rgba(255, 220, 0, 0.2);
  border-left: 3px solid rgba(255, 180, 0, 0.8);
  padding: 4px 8px;
  border-radius: 0 4px 4px 0;
  font-style: italic;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const CommentBody = styled.div`
  font-size: 0.85rem;
  color: rgb(var(--mdui-color-on-surface));
  line-height: 1.5;
`;

const CardMeta = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const AuthorName = styled.span`
  font-size: 0.75rem;
  font-weight: 600;
  color: rgb(var(--mdui-color-primary));
`;

const TimeLabel = styled.span`
  font-size: 0.75rem;
  color: rgb(var(--mdui-color-on-surface-variant));
`;

const CardActions = styled.div`
  display: flex;
  gap: 2px;
  justify-content: flex-end;
  align-items: center;
`;

const ReplyArea = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
`;

const ResolvedToggle = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 8px 16px;
  background: none;
  border: none;
  border-top: 1px solid rgb(var(--mdui-color-outline-variant));
  cursor: pointer;
  font-size: 0.8rem;
  color: rgb(var(--mdui-color-on-surface-variant));
  text-align: left;

  &:hover {
    background: rgb(var(--mdui-color-surface-container));
  }
`;
