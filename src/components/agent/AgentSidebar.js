"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import styled, { keyframes, css } from "styled-components";
import { X, Send, Loader2, ChevronRight, BookOpen, Sparkles } from "lucide-react";
import katex from "katex";

// ─────────────────────────────────────────────
// 애니메이션 정의
// ─────────────────────────────────────────────
const slideIn = keyframes`
  from { transform: translateX(100%); opacity: 0; }
  to   { transform: translateX(0);    opacity: 1; }
`;

const slideOut = keyframes`
  from { transform: translateX(0);    opacity: 1; }
  to   { transform: translateX(100%); opacity: 0; }
`;

const fadeIn = keyframes`
  from { opacity: 0; transform: translateY(6px); }
  to   { opacity: 1; transform: translateY(0); }
`;

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50%       { opacity: 0.4; }
`;

const dotFlow = keyframes`
  0%   { transform: translateY(0); }
  33%  { transform: translateY(-4px); }
  66%  { transform: translateY(0); }
`;

// ─────────────────────────────────────────────
// 마크다운 → HTML 간이 변환 (LaTeX 지원 추가)
// ─────────────────────────────────────────────
function renderMarkdown(text) {
  if (!text) return "";
  
  // 1. LaTeX 수식 렌더링 (블록: $$...$$, 인라인: $...$)
  let htmlText = text.replace(/\$\$([\s\S]+?)\$\$/g, (match, math) => {
    try {
      return katex.renderToString(math, { displayMode: true, throwOnError: false });
    } catch (e) {
      return match; // 파싱 실패 시 원본 유지
    }
  });

  htmlText = htmlText.replace(/\$([^$\n]+?)\$/g, (match, math) => {
    try {
      return katex.renderToString(math, { displayMode: false, throwOnError: false });
    } catch (e) {
      return match;
    }
  });

  // 2. 기본 마크다운 파싱
  return htmlText
    .replace(/^### (.+)$/gm, "<h3>$1</h3>")
    .replace(/^## (.+)$/gm, "<h2>$1</h2>")
    .replace(/^# (.+)$/gm, "<h1>$1</h1>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`(.+?)`/g, "<code>$1</code>")
    .replace(/^- (.+)$/gm, "<li>$1</li>")
    .replace(/(<li>.*<\/li>)/gs, "<ul>$1</ul>")
    .replace(/\n\n/g, "</p><p>")
    .replace(/^(?!<[h|u|l|p])/gm, "")
    .replace(/^(.+)(?<!>)$/gm, (m) =>
      m.startsWith("<") ? m : `<p>${m}</p>`
    );
}

// ─────────────────────────────────────────────
// 서브 컴포넌트: 상태 로그 아이템
// ─────────────────────────────────────────────
function StatusItem({ item }) {
  return (
    <StatusRow $done={item.done} style={{ animationDelay: "0ms" }}>
      <StatusEmoji>{item.emoji}</StatusEmoji>
      <StatusText>{item.message}</StatusText>
      {!item.done && (
        <LoadingDots>
          <span />
          <span />
          <span />
        </LoadingDots>
      )}
    </StatusRow>
  );
}

// ─────────────────────────────────────────────
// 서브 컴포넌트: 채팅 버블
// ─────────────────────────────────────────────
function MessageBubble({ msg, onInsert }) {
  if (msg.role === "user") {
    return (
      <UserBubble>
        <BubbleText>{msg.content}</BubbleText>
      </UserBubble>
    );
  }

  if (msg.type === "status_group") {
    return (
      <AgentStatusBlock>
        {msg.steps.map((s, i) => (
          <StatusItem key={i} item={s} />
        ))}
      </AgentStatusBlock>
    );
  }

  if (msg.type === "result") {
    return (
      <ResultBubble>
        <ResultIntro>
          <Sparkles size={14} />
          이건 이런겁니다! 하고 정리해왔습니다.
        </ResultIntro>
        <MarkdownContent
          dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content) }}
        />
        <InsertButton onClick={() => onInsert(msg.content)}>
          <BookOpen size={14} />
          본문에 삽입하기
        </InsertButton>
      </ResultBubble>
    );
  }

  if (msg.type === "error") {
    return (
      <ErrorBubble>
        ⚠️ {msg.content}
      </ErrorBubble>
    );
  }

  return (
    <AgentBubble>
      <BubbleText>{msg.content}</BubbleText>
    </AgentBubble>
  );
}

// ─────────────────────────────────────────────
// 메인 컴포넌트
// ─────────────────────────────────────────────
export default function AgentSidebar({ isOpen, onClose, onOpen, editorRef }) {
  const [messages, setMessages] = useState([
    {
      role: "agent",
      type: "intro",
      content:
        "안녕하세요! 저는 웹 리서치 AI 에이전트입니다.\n무엇을 조사해 드릴까요? 주제나 질문을 입력하면 실시간으로 웹을 탐색해 정리해 드립니다. 🔍\n(현재 작성 중인 글에 대한 피드백이나 요약, 추가 작성도 요청할 수 있어요!)",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  const inputRef = useRef(null);
  const bottomRef = useRef(null);
  const abortRef = useRef(null);

  // ── 열림/닫힘 애니메이션 처리 ──
  useEffect(() => {
    if (isOpen) {
      setIsVisible(true);
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  // ── 메시지 추가마다 스크롤 하단 이동 ──
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── SSE 스트리밍 리서치 실행 ──
  const handleSubmit = useCallback(async () => {
    const query = input.trim();
    if (!query || isLoading) return;

    setInput("");
    setIsLoading(true);

    // 사용자 메시지 추가
    setMessages((prev) => [
      ...prev,
      { role: "user", content: query },
    ]);

    // 상태 로그 그룹 초기화
    const statusGroupId = Date.now();
    setMessages((prev) => [
      ...prev,
      {
        role: "agent",
        type: "status_group",
        id: statusGroupId,
        steps: [],
      },
    ]);

    try {
      const controller = new AbortController();
      abortRef.current = controller;

      const contextDocument = editorRef?.current?.getSnapshot?.() || "";

      const response = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, context: contextDocument }),
        signal: controller.signal,
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const data = JSON.parse(line.slice(6));

            if (data.type === "status") {
              // 상태 로그 그룹에 추가
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === statusGroupId
                    ? {
                        ...m,
                        steps: [
                          // 같은 step이면 업데이트, 없으면 추가
                          ...m.steps.filter((s) => s.step !== data.step),
                          {
                            emoji: data.emoji,
                            message: data.message,
                            step: data.step,
                            done: data.done || false,
                          },
                        ].sort((a, b) => a.step - b.step),
                      }
                    : m
                )
              );
            } else if (data.type === "result") {
              // 최종 결과 메시지 추가
              setMessages((prev) => [
                ...prev,
                {
                  role: "agent",
                  type: "result",
                  content: data.summary,
                  sources: data.sources,
                },
              ]);
            } else if (data.type === "error") {
              setMessages((prev) => [
                ...prev,
                {
                  role: "agent",
                  type: "error",
                  content: data.message,
                },
              ]);
            }
          } catch {}
        }
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        setMessages((prev) => [
          ...prev,
          {
            role: "agent",
            type: "error",
            content: "리서치 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
          },
        ]);
      }
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading]);

  // ── 에디터에 텍스트 삽입 ──
  const handleInsert = useCallback(
    (text) => {
      if (editorRef?.current?.insertText) {
        editorRef.current.insertText(text);
        onClose();
      }
    },
    [editorRef, onClose]
  );

  // ── Enter 키 제출 ──
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  if (!isOpen && !isVisible) {
    if (isLoading) {
      const lastStatusGroup = [...messages].reverse().find(m => m.type === "status_group");
      const latestStep = lastStatusGroup?.steps?.slice(-1)[0];

      return (
        <ProgressWidget onClick={onOpen}>
          <div style={{ color: "rgb(var(--mdui-color-primary))" }}>
            <Loader2 size={20} style={{ animation: "spin 1s linear infinite" }} />
          </div>
          <ProgressText>
            <span className="title">AI 리서치 진행 중</span>
            <span className="desc">
              {latestStep ? `${latestStep.emoji} ${latestStep.message}` : "정보를 수집하고 있습니다..."}
            </span>
          </ProgressText>
        </ProgressWidget>
      );
    }
    return null;
  }

  return (
    <Overlay $isOpen={isOpen} onClick={onClose}>
      <Sidebar
        $isOpen={isOpen}
        onClick={(e) => e.stopPropagation()}
        onAnimationEnd={() => {
          if (!isOpen) setIsVisible(false);
        }}
      >
        {/* 헤더 */}
        <Header>
          <HeaderLeft>
            <AgentIcon>
              <Sparkles size={16} />
            </AgentIcon>
            <HeaderTitle>
              <span>AI 리서치 에이전트</span>
              <HeaderSub>웹을 탐색하고 정리해 드립니다</HeaderSub>
            </HeaderTitle>
          </HeaderLeft>
          <CloseBtn onClick={onClose} title="닫기 (Ctrl+I)">
            <X size={18} />
          </CloseBtn>
        </Header>

        <Divider />

        {/* 채팅 메시지 영역 */}
        <MessagesArea>
          {messages.map((msg, idx) => (
            <MessageBubble key={idx} msg={msg} onInsert={handleInsert} />
          ))}

          {/* 로딩 인디케이터 */}
          {isLoading && messages[messages.length - 1]?.type !== "status_group" && (
            <AgentBubble>
              <LoadingDots>
                <span />
                <span />
                <span />
              </LoadingDots>
            </AgentBubble>
          )}

          <div ref={bottomRef} />
        </MessagesArea>

        {/* 입력창 */}
        <InputArea>
          <InputWrapper>
            <TextInput
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="무엇을 조사해 드릴까요?"
              disabled={isLoading}
              rows={2}
            />
            <SendBtn
              onClick={handleSubmit}
              disabled={!input.trim() || isLoading}
              $active={!!input.trim() && !isLoading}
            >
              {isLoading ? (
                <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} />
              ) : (
                <Send size={16} />
              )}
            </SendBtn>
          </InputWrapper>
          <InputHint>Enter로 전송 · Shift+Enter 줄바꿈</InputHint>
        </InputArea>
      </Sidebar>
    </Overlay>
  );
}

// ─────────────────────────────────────────────
// Styled Components
// ─────────────────────────────────────────────

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: transparent;
  pointer-events: ${({ $isOpen }) => ($isOpen ? "auto" : "none")};
`;

const Sidebar = styled.aside`
  position: absolute;
  right: 0;
  top: 0;
  bottom: 0;
  width: 420px;
  max-width: 95vw;
  background: rgb(var(--mdui-color-surface-container));
  border-left: 1px solid rgb(var(--mdui-color-outline-variant));
  display: flex;
  flex-direction: column;
  animation: ${({ $isOpen }) => ($isOpen ? slideIn : slideOut)} 0.28s
    cubic-bezier(0.4, 0, 0.2, 1) both;

  @media (max-width: 600px) {
    width: 100vw;
  }
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  flex-shrink: 0;
`;

const HeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const AgentIcon = styled.div`
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(
    135deg,
    rgb(var(--mdui-color-primary)) 0%,
    rgb(var(--mdui-color-tertiary, 125, 82, 96)) 100%
  );
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
`;

const HeaderTitle = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;

  > span {
    font-size: 0.95rem;
    font-weight: 600;
    color: rgb(var(--mdui-color-on-surface));
  }
`;

const HeaderSub = styled.span`
  font-size: 0.75rem;
  color: rgb(var(--mdui-color-on-surface-variant));
`;

const CloseBtn = styled.button`
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid rgb(var(--mdui-color-outline-variant));
  background: transparent;
  color: rgb(var(--mdui-color-on-surface-variant));
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s;
  flex-shrink: 0;

  &:hover {
    background: rgb(var(--mdui-color-surface-container-high));
    color: rgb(var(--mdui-color-on-surface));
  }
`;

const Divider = styled.div`
  height: 1px;
  background: rgb(var(--mdui-color-outline-variant));
  flex-shrink: 0;
`;

const MessagesArea = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 20px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;

  scrollbar-width: thin;
  scrollbar-color: rgb(var(--mdui-color-outline-variant)) transparent;

  &::-webkit-scrollbar {
    width: 4px;
  }
  &::-webkit-scrollbar-thumb {
    background: rgb(var(--mdui-color-outline-variant));
    border-radius: 2px;
  }
`;

const baseBubble = css`
  animation: ${fadeIn} 0.2s ease both;
  line-height: 1.6;
  font-size: 0.875rem;
`;

const UserBubble = styled.div`
  ${baseBubble}
  align-self: flex-end;
  background: rgb(var(--mdui-color-primary));
  color: rgb(var(--mdui-color-on-primary));
  padding: 10px 14px;
  border-radius: 16px 16px 4px 16px;
  max-width: 85%;
  word-break: break-word;
`;

const AgentBubble = styled.div`
  ${baseBubble}
  align-self: flex-start;
  background: rgb(var(--mdui-color-surface-container-high));
  color: rgb(var(--mdui-color-on-surface));
  padding: 10px 14px;
  border-radius: 4px 16px 16px 16px;
  max-width: 92%;
  word-break: break-word;
  white-space: pre-wrap;
`;

const AgentStatusBlock = styled.div`
  ${baseBubble}
  align-self: flex-start;
  background: rgb(var(--mdui-color-surface-container-high));
  border: 1px solid rgb(var(--mdui-color-outline-variant));
  border-radius: 12px;
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: 95%;
  width: 100%;
`;

const StatusRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  animation: ${fadeIn} 0.2s ease both;
  opacity: ${({ $done }) => ($done ? 0.7 : 1)};
`;

const StatusEmoji = styled.span`
  font-size: 1rem;
  flex-shrink: 0;
`;

const StatusText = styled.span`
  font-size: 0.82rem;
  color: rgb(var(--mdui-color-on-surface-variant));
  flex: 1;
`;

const ResultBubble = styled.div`
  ${baseBubble}
  align-self: flex-start;
  background: rgb(var(--mdui-color-surface-container-high));
  border: 1px solid rgb(var(--mdui-color-outline-variant));
  border-radius: 12px;
  padding: 16px;
  max-width: 98%;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const ResultIntro = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.82rem;
  font-weight: 600;
  color: rgb(var(--mdui-color-primary));
`;

const MarkdownContent = styled.div`
  font-size: 0.85rem;
  color: rgb(var(--mdui-color-on-surface));
  line-height: 1.7;
  max-height: 420px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgb(var(--mdui-color-outline-variant)) transparent;

  h1 { font-size: 1.1rem; font-weight: 700; margin: 12px 0 6px; }
  h2 { font-size: 1rem; font-weight: 600; margin: 10px 0 5px; color: rgb(var(--mdui-color-primary)); }
  h3 { font-size: 0.9rem; font-weight: 600; margin: 8px 0 4px; }
  strong { font-weight: 700; }
  em { font-style: italic; opacity: 0.85; }
  code {
    background: rgb(var(--mdui-color-surface-container));
    border-radius: 4px;
    padding: 1px 5px;
    font-family: monospace;
    font-size: 0.82rem;
  }
  ul { padding-left: 18px; margin: 6px 0; }
  li { margin: 3px 0; }
  p { margin: 6px 0; }
`;

const ErrorBubble = styled.div`
  ${baseBubble}
  align-self: flex-start;
  background: rgba(var(--mdui-color-error), 0.1);
  border: 1px solid rgba(var(--mdui-color-error), 0.3);
  color: rgb(var(--mdui-color-error));
  padding: 10px 14px;
  border-radius: 12px;
  max-width: 92%;
`;

const InsertButton = styled.button`
  align-self: flex-end;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 8px;
  border: 1px solid rgb(var(--mdui-color-primary));
  background: transparent;
  color: rgb(var(--mdui-color-primary));
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;

  &:hover {
    background: rgb(var(--mdui-color-primary));
    color: rgb(var(--mdui-color-on-primary));
  }
`;

const BubbleText = styled.span`
  white-space: pre-wrap;
  word-break: break-word;
`;

const LoadingDots = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 3px;

  span {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: rgb(var(--mdui-color-on-surface-variant));
    animation: ${dotFlow} 1.2s ease-in-out infinite;

    &:nth-child(2) { animation-delay: 0.2s; }
    &:nth-child(3) { animation-delay: 0.4s; }
  }
`;

const InputArea = styled.div`
  padding: 12px 16px 16px;
  flex-shrink: 0;
  border-top: 1px solid rgb(var(--mdui-color-outline-variant));
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const InputWrapper = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 8px;
  background: rgb(var(--mdui-color-surface-container-high));
  border: 1px solid rgb(var(--mdui-color-outline-variant));
  border-radius: 12px;
  padding: 8px 12px;
  transition: border-color 0.15s;

  &:focus-within {
    border-color: rgb(var(--mdui-color-primary));
  }
`;

const TextInput = styled.textarea`
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  resize: none;
  color: rgb(var(--mdui-color-on-surface));
  font-size: 0.875rem;
  line-height: 1.5;
  font-family: inherit;
  min-height: 40px;
  max-height: 120px;

  &::placeholder {
    color: rgb(var(--mdui-color-on-surface-variant));
    opacity: 0.6;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const SendBtn = styled.button`
  width: 34px;
  height: 34px;
  border-radius: 8px;
  border: none;
  background: ${({ $active }) =>
    $active ? "rgb(var(--mdui-color-primary))" : "transparent"};
  color: ${({ $active }) =>
    $active
      ? "rgb(var(--mdui-color-on-primary))"
      : "rgb(var(--mdui-color-on-surface-variant))"};
  cursor: ${({ $active }) => ($active ? "pointer" : "not-allowed")};
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s;
  flex-shrink: 0;

  &:hover:not(:disabled) {
    transform: scale(1.05);
  }

  @keyframes spin {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }
`;

const InputHint = styled.div`
  font-size: 0.72rem;
  color: rgb(var(--mdui-color-on-surface-variant));
  opacity: 0.6;
  text-align: right;
  padding-right: 2px;
`;

const ProgressWidget = styled.div`
  position: fixed;
  bottom: 24px;
  right: 24px;
  background: rgb(var(--mdui-color-surface-container-high));
  border: 1px solid rgba(var(--mdui-color-primary), 0.3);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
  border-radius: 12px;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  gap: 14px;
  z-index: 150;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  animation: ${fadeIn} 0.3s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 12px 28px rgba(0, 0, 0, 0.35);
    border-color: rgb(var(--mdui-color-primary));
  }
`;

const ProgressText = styled.div`
  display: flex;
  flex-direction: column;
  gap: 3px;
  
  .title {
    font-size: 0.72rem;
    font-weight: 700;
    color: rgb(var(--mdui-color-primary));
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  
  .desc {
    font-size: 0.85rem;
    color: rgb(var(--mdui-color-on-surface));
    font-weight: 500;
  }
`;
