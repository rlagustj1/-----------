"use client";

import React, { useState, useRef, useEffect } from "react";
import styled from "styled-components";
import { useAppContent } from "@/components/provider/AppContext";
import LatexRenderer from "@/components/LatexRenderer";
import { PageLayout, Content } from "@/components/common/PageLayout";
import { PageTitle } from "@/components/common/PageTitle";
import {
  FileText,
  Save,
  Trash2,
  ChevronRight,
  ArrowLeft,
  Bot,
  User,
} from "lucide-react";
import { alert } from "mdui/functions/alert.js";
import { confirm } from "mdui/functions/confirm.js";
import { snackbar } from "mdui/functions/snackbar.js";

const ChatContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: calc(100vh - 200px);
  min-height: 600px;
  gap: 16px;
`;

const MessagesArea = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  background: rgb(var(--mdui-color-surface-container-low));
  border-radius: 24px;

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  &::-webkit-scrollbar-thumb {
    background: rgba(var(--mdui-color-on-surface), 0.1);
    border-radius: 3px;
  }
`;

const MessageBubble = styled.div`
  max-width: 80%;
  padding: 16px 20px;
  border-radius: 20px;
  font-size: 1rem;
  line-height: 1.6;
  position: relative;
  align-self: ${(props) => (props.$isUser ? "flex-end" : "flex-start")};
  background-color: ${(props) =>
    props.$isUser
      ? "rgb(var(--mdui-color-primary))"
      : "rgb(var(--mdui-color-surface-container-highest))"};
  color: ${(props) =>
    props.$isUser
      ? "rgb(var(--mdui-color-on-primary))"
      : "rgb(var(--mdui-color-on-surface))"};
  border-bottom-right-radius: ${(props) => (props.$isUser ? "4px" : "20px")};
  border-bottom-left-radius: ${(props) => (props.$isUser ? "20px" : "4px")};
`;

const InputArea = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: rgb(var(--mdui-color-surface-container));
  border-radius: 28px;
`;

const HiddenInput = styled.input`
  display: none;
`;

const HistorySection = styled.div`
  margin-top: 40px;
`;

const HistoryList = styled("mdui-list")`
  background: rgb(var(--mdui-color-surface-container));
  border-radius: 16px;
  overflow: hidden;
`;

export default function AssignmentHelperPage() {
  const { assistHistory, setAssistHistory } = useAppContent();
  const [file, setFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [fileReady, setFileReady] = useState(false);
  const [fileContent, setFileContent] = useState("");
  const [fileName, setFileName] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "안녕하세요! 수행평가 과제 파일(PDF, 이미지, 텍스트)을 올려주시면 분석을 도와드릴게요.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  // --- Handlers (copied & adapted) ---
  const handleFileUpload = async (e) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch("/api/assist/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "파일 업로드 실패");
      }

      setFileReady(true);
      setFileName(data.fileName);
      setFileContent(data.analysis);

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `📄 파일 "${data.fileName}" 분석이 완료되었습니다!\n\n${data.analysis}\n\n---\n궁금한 점이 있으면 자유롭게 질문해주세요!`,
        },
      ]);
    } catch (error) {
      console.error("Upload Error:", error);
      alert({
        headline: "오류",
        description: `파일 업로드 실패: ${error.message}`,
        confirmText: "확인",
      });
      setFile(null);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!input.trim() || !fileReady) return;

    const userMsg = input;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMsg }]);
    setIsThinking(true);

    try {
      const response = await fetch("/api/assist/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMsg,
          fileContent,
          fileName,
          chatHistory: messages.filter((m) => m.role !== "system"),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "응답 생성 실패");
      }

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.response },
      ]);
    } catch (error) {
      console.error("Chat Error:", error);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "죄송합니다. 오류가 발생했습니다: " + error.message,
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleSaveChat = () => {
    if (messages.length <= 1) return;
    const record = {
      fileName,
      fileContent,
      messages,
      date: new Date().toLocaleDateString("ko-KR"),
      timestamp: new Date().toISOString(),
      messageCount: messages.filter((m) => m.role === "user").length,
    };
    setAssistHistory((prev) => [record, ...prev]);
    snackbar({ message: "대화가 저장되었습니다!" });
  };

  const handleNewChat = () => {
    setFile(null);
    setFileReady(false);
    setFileContent("");
    setFileName("");
    setMessages([
      {
        role: "assistant",
        content:
          "안녕하세요! 수행평가 과제 파일(PDF, 이미지, 텍스트)을 올려주시면 분석을 도와드릴게요.",
      },
    ]);
    setInput("");
  };

  const handleLoadHistory = (record) => {
    setFile({ name: record.fileName });
    setFileName(record.fileName);
    setFileContent(record.fileContent);
    setMessages(record.messages);
    setFileReady(true);
  };

  const handleDeleteHistory = (e, idx) => {
    e.stopPropagation();
    confirm({
      headline: "삭제 확인",
      description: "이 대화 기록을 삭제하시겠습니까?",
      confirmText: "예",
      cancelText: "아니오",
    })
      .then(() => {
        setAssistHistory((prev) => prev.filter((_, i) => i !== idx));
      })
      .catch(() => {});
  };

  return (
    <PageLayout>
      <Content>
        <PageTitle>과제 도우미</PageTitle>

        {!fileReady ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 40,
              alignItems: "center",
              justifyContent: "center",
              minHeight: "60vh",
            }}
          >
            <mdui-card
              clickable
              variant="outlined"
              style={{
                width: "100%",
                maxWidth: "600px",
                padding: "60px 40px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
                cursor: "pointer",
                borderStyle: "dashed",
                borderWidth: "2px",
              }}
              onClick={() => fileInputRef.current?.click()}
            >
              {isUploading ? (
                <>
                  <mdui-circular-progress style={{ marginBottom: 20 }} />
                  <h3>AI가 자료를 분석하고 있어요...</h3>
                  <p style={{ opacity: 0.7 }}>잠시만 기다려주세요</p>
                </>
              ) : (
                <>
                  <mdui-icon
                    name="upload_file--outlined"
                    style={{ fontSize: 48, marginBottom: 16 }}
                  />
                  <h3>수행평가 자료 업로드</h3>
                  <p style={{ opacity: 0.7 }}>
                    클릭하여 PDF, 이미지, 텍스트 파일을 업로드하세요
                  </p>
                </>
              )}
            </mdui-card>
            <HiddenInput
              ref={fileInputRef}
              type="file"
              onChange={handleFileUpload}
              accept=".pdf,.txt,.docx,.md,.png,.jpg,.jpeg"
            />

            {assistHistory && assistHistory.length > 0 && (
              <HistorySection style={{ width: "100%", maxWidth: "600px" }}>
                <h3
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 16,
                  }}
                >
                  <mdui-icon name="history--outlined" /> 이전 대화 기록
                </h3>
                <HistoryList>
                  {assistHistory.map((record, idx) => (
                    <mdui-list-item
                      key={idx}
                      onClick={() => handleLoadHistory(record)}
                      rounded
                    >
                      <mdui-icon slot="icon" name="description--outlined" />
                      <div style={{ marginLeft: 8 }}>
                        <div style={{ fontWeight: 600 }}>{record.fileName}</div>
                        <div style={{ fontSize: "0.8rem", opacity: 0.7 }}>
                          {record.date} · 질문 {record.messageCount}개
                        </div>
                      </div>
                      <mdui-button-icon
                        slot="end-icon"
                        icon="delete--outlined"
                        onClick={(e) => handleDeleteHistory(e, idx)}
                      ></mdui-button-icon>
                    </mdui-list-item>
                  ))}
                </HistoryList>
              </HistorySection>
            )}
          </div>
        ) : (
          <ChatContainer>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "0 10px",
              }}
            >
              <div
                style={{ display: "flex", alignItems: "center", gap: 10 }}
                title={file?.name || fileName}
              >
                <mdui-icon
                  name="description--outlined"
                  style={{ color: "rgb(var(--mdui-color-primary))" }}
                />
                <span style={{ fontWeight: 600 }}>
                  {file?.name || fileName}
                </span>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <mdui-button variant="text" onClick={handleSaveChat}>
                  <mdui-icon slot="icon" name="save--outlined" /> 저장
                </mdui-button>
                <mdui-button variant="text" onClick={handleNewChat}>
                  <mdui-icon slot="icon" name="add--outlined" /> 새 대화
                </mdui-button>
              </div>
            </div>

            <MessagesArea>
              {messages.map((msg, idx) => (
                <MessageBubble key={idx} $isUser={msg.role === "user"}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      marginBottom: 4,
                      fontSize: "0.8rem",
                      opacity: 0.8,
                    }}
                  >
                    {msg.role === "assistant" ? (
                      <Bot size={16} />
                    ) : (
                      <User size={16} />
                    )}
                    {msg.role === "assistant" ? "AI Assist" : "Me"}
                  </div>
                  <LatexRenderer text={msg.content} />
                </MessageBubble>
              ))}
              {isThinking && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "0 20px",
                    opacity: 0.6,
                  }}
                >
                  <mdui-circular-progress style={{ width: 20, height: 20 }} />
                  생각 중...
                </div>
              )}
              <div ref={messagesEndRef} />
            </MessagesArea>

            <InputArea>
              <mdui-text-field
                variant="outlined"
                placeholder="궁금한 점을 물어보세요..."
                value={input}
                onInput={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                style={{ flex: 1 }}
                rows="1"
              ></mdui-text-field>
              <mdui-button-icon
                icon="send--outlined"
                onClick={handleSendMessage}
                disabled={!input.trim() || isThinking}
              ></mdui-button-icon>
            </InputArea>
          </ChatContainer>
        )}
      </Content>
    </PageLayout>
  );
}
