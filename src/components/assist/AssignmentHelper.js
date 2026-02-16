"use client";

import React, { useState, useRef, useEffect } from "react";
import styled from "styled-components";
import { Upload, Bot, Send, Loader2, FileText, Sparkles, AlertCircle, X, Save, History, Trash2, ChevronRight, ArrowLeft } from "lucide-react";
import LatexRenderer from "@/components/LatexRenderer";
import { useAppContent } from "@/components/AppContext";

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const UploadBox = styled.div`
  border: 2px dashed rgba(255, 255, 255, 0.15);
  border-radius: 20px;
  padding: 60px 40px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  background: rgba(255, 255, 255, 0.02);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  margin: 0 auto;
  max-width: 600px;
  width: 100%;

  &:hover {
    border-color: #a29bfe;
    background: rgba(162, 155, 254, 0.05);
    transform: translateY(-2px);
  }

  svg {
    color: #a29bfe;
    margin-bottom: 8px;
  }

  h3 {
    font-size: 1.2rem;
    font-weight: 600;
    color: #fff;
    margin: 0;
  }

  p {
    color: rgba(255, 255, 255, 0.6);
    font-size: 0.9rem;
    margin: 0;
  }
`;

const ChatContainer = styled.div`
  flex: 1;
  background: rgba(20, 20, 28, 0.6);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 24px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  height: 650px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
`;

const FileInfoBar = styled.div`
  padding: 16px 24px;
  background: rgba(255, 255, 255, 0.03);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  align-items: center;
  justify-content: space-between;

  .file-name {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 0.95rem;
    color: #fff;
    font-weight: 600;
  }
`;

const MessagesArea = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  scroll-behavior: smooth;

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  &::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.1);
    border-radius: 3px;
  }
`;

const MessageBubble = styled.div`
  max-width: 80%;
  padding: 14px 18px;
  border-radius: 18px;
  font-size: 0.95rem;
  line-height: 1.6;
  white-space: pre-wrap;
  align-self: ${props => props.$isUser ? 'flex-end' : 'flex-start'};
  background: ${props => props.$isUser ? 'linear-gradient(135deg, #6c5ce7, #a29bfe)' : 'rgba(255, 255, 255, 0.06)'};
  color: ${props => props.$isUser ? '#ffffff' : 'rgba(255, 255, 255, 0.9)'};
  border-bottom-right-radius: ${props => props.$isUser ? '4px' : '18px'};
  border-bottom-left-radius: ${props => props.$isUser ? '18px' : '4px'};
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  border: ${props => props.$isUser ? 'none' : '1px solid rgba(255, 255, 255, 0.05)'};
`;

const InputSection = styled.div`
  padding: 20px;
  background: rgba(255, 255, 255, 0.02);
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  gap: 12px;
  align-items: flex-end;
`;

const ChatInput = styled.textarea`
  flex: 1;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  padding: 14px 16px;
  color: #fff;
  font-size: 0.95rem;
  resize: none;
  min-height: 52px;
  max-height: 150px;
  outline: none;
  transition: all 0.2s;
  line-height: 1.5;

  &:focus {
    border-color: #a29bfe;
    background: rgba(255, 255, 255, 0.08);
  }

  &::placeholder {
    color: rgba(255, 255, 255, 0.3);
  }
`;

const SendButton = styled.button`
  width: 52px;
  height: 52px;
  border-radius: 16px;
  background: linear-gradient(135deg, #6c5ce7, #a29bfe);
  border: none;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(108, 92, 231, 0.3);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
  }
`;

const HeaderBtn = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.04);
  color: rgba(255, 255, 255, 0.7);
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: rgba(162, 155, 254, 0.1);
    border-color: #a29bfe;
    color: #a29bfe;
  }
`;

// History Components
const HistorySection = styled.div`
  max-width: 600px;
  width: 100%;
  margin: 0 auto;
`;

const HistoryTitle = styled.h3`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1rem;
  font-weight: 700;
  color: #fff;
  margin-bottom: 12px;
`;

const HistoryList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const HistoryItem = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: rgba(162, 155, 254, 0.06);
    border-color: rgba(162, 155, 254, 0.2);
  }
`;

const HistoryDeleteBtn = styled.button`
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  padding: 4px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  opacity: 0;
  transition: all 0.2s;

  ${HistoryItem}:hover & {
    opacity: 1;
  }

  &:hover {
    color: #ff4d4d;
    background: rgba(255, 77, 77, 0.1);
  }
`;

export default function AssignmentHelper() {
    const { assistHistory, setAssistHistory } = useAppContent();
    const [file, setFile] = useState(null);
    const [isUploading, setIsUploading] = useState(false);
    const [fileReady, setFileReady] = useState(false);
    const [fileContent, setFileContent] = useState("");
    const [fileName, setFileName] = useState("");
    const [messages, setMessages] = useState([
        { role: 'assistant', content: "안녕하세요! 수행평가 과제 파일(PDF, 이미지, 텍스트)을 올려주시면 분석을 도와드릴게요." }
    ]);
    const [input, setInput] = useState("");
    const [isThinking, setIsThinking] = useState(false);
    const messagesEndRef = useRef(null);
    const fileInputRef = useRef(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, isThinking]);

    const handleSaveChat = () => {
        if (messages.length <= 1) return;
        const record = {
            fileName,
            fileContent,
            messages,
            date: new Date().toLocaleDateString("ko-KR"),
            timestamp: new Date().toISOString(),
            messageCount: messages.filter(m => m.role === 'user').length,
        };
        setAssistHistory(prev => [record, ...prev]);
        alert("대화가 저장되었습니다!");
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
        if (confirm("이 대화 기록을 삭제하시겠습니까?")) {
            setAssistHistory(prev => prev.filter((_, i) => i !== idx));
        }
    };

    const handleNewChat = () => {
        setFile(null);
        setFileReady(false);
        setFileContent("");
        setFileName("");
        setMessages([{ role: 'assistant', content: "안녕하세요! 수행평가 과제 파일(PDF, 이미지, 텍스트)을 올려주시면 분석을 도와드릴게요." }]);
        setInput("");
    };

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

            setMessages(prev => [...prev, {
                role: 'assistant',
                content: `📄 파일 "${data.fileName}" 분석이 완료되었습니다!\n\n${data.analysis}\n\n---\n궁금한 점이 있으면 자유롭게 질문해주세요!`
            }]);

        } catch (error) {
            console.error("Upload Error:", error);
            alert(`파일 업로드 실패: ${error.message}`);
            setFile(null);
        } finally {
            setIsUploading(false);
        }
    };

    const handleSendMessage = async () => {
        if (!input.trim() || !fileReady) return;

        const userMsg = input;
        setInput("");
        setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
        setIsThinking(true);

        try {
            const response = await fetch("/api/assist/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    message: userMsg,
                    fileContent,
                    fileName,
                    chatHistory: messages.filter(m => m.role !== 'system'),
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "응답 생성 실패");
            }

            setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
        } catch (error) {
            console.error("Chat Error:", error);
            setMessages(prev => [...prev, { role: 'assistant', content: "죄송합니다. 오류가 발생했습니다: " + error.message }]);
        } finally {
            setIsThinking(false);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    return (
        <Container>
            {!fileReady ? (
                <>
                    <UploadBox onClick={() => fileInputRef.current?.click()}>
                        {isUploading ? (
                            <>
                                <Loader2 size={48} className="animate-spin" style={{ color: "#a29bfe" }} />
                                <h3>AI가 자료를 분석하고 있어요...</h3>
                                <p>잠시만 기다려주세요 (파일 크기에 따라 시간이 걸릴 수 있습니다)</p>
                            </>
                        ) : (
                            <>
                                <Upload size={48} />
                                <h3>수행평가 자료 업로드</h3>
                                <p>클릭하여 PDF, 이미지, 텍스트 파일을 업로드하세요</p>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    style={{ display: "none" }}
                                    onChange={handleFileUpload}
                                    accept=".pdf,.txt,.docx,.md,.png,.jpg,.jpeg"
                                />
                            </>
                        )}
                    </UploadBox>

                    {assistHistory && assistHistory.length > 0 && (
                        <HistorySection>
                            <HistoryTitle>
                                <History size={18} color="#a29bfe" />
                                이전 대화 기록
                                <span style={{ fontSize: "0.8rem", fontWeight: 400, color: "rgba(255,255,255,0.6)" }}>({assistHistory.length}개)</span>
                            </HistoryTitle>
                            <HistoryList>
                                {assistHistory.map((record, idx) => (
                                    <HistoryItem key={idx} onClick={() => handleLoadHistory(record)}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
                                            <FileText size={16} color="#a29bfe" style={{ flexShrink: 0 }} />
                                            <div style={{ minWidth: 0 }}>
                                                <div style={{ fontWeight: 600, color: "#fff", fontSize: "0.9rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                                    {record.fileName}
                                                </div>
                                                <div style={{ fontSize: "0.75rem", color: "rgba(255,255,255,0.6)", marginTop: 2 }}>
                                                    {record.date} · 질문 {record.messageCount}개
                                                </div>
                                            </div>
                                        </div>
                                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                            <HistoryDeleteBtn onClick={(e) => handleDeleteHistory(e, idx)}>
                                                <Trash2 size={14} />
                                            </HistoryDeleteBtn>
                                            <ChevronRight size={16} color="rgba(255,255,255,0.6)" />
                                        </div>
                                    </HistoryItem>
                                ))}
                            </HistoryList>
                        </HistorySection>
                    )}
                </>
            ) : (
                <ChatContainer>
                    <FileInfoBar>
                        <div className="file-name">
                            <FileText size={18} color="#a29bfe" />
                            {file?.name || fileName}
                        </div>
                        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                            <HeaderBtn onClick={handleSaveChat} title="대화 저장">
                                <Save size={16} /> 저장
                            </HeaderBtn>
                            <HeaderBtn onClick={handleNewChat} title="새 대화">
                                <ArrowLeft size={16} /> 새 대화
                            </HeaderBtn>
                        </div>
                    </FileInfoBar>

                    <MessagesArea>
                        {messages.map((msg, idx) => (
                            <MessageBubble key={idx} $isUser={msg.role === 'user'}>
                                <LatexRenderer text={msg.content} />
                            </MessageBubble>
                        ))}
                        {isThinking && (
                            <div style={{ display: "flex", gap: "8px", alignItems: "center", color: "rgba(255,255,255,0.6)", fontSize: "0.85rem", paddingLeft: "10px" }}>
                                <Loader2 size={14} className="animate-spin" /> 생각 중...
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </MessagesArea>

                    <InputSection>
                        <ChatInput
                            placeholder="자료에 대해 궁금한 점을 물어보세요..."
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                        />
                        <SendButton onClick={handleSendMessage} disabled={!input.trim() || isThinking}>
                            <Send size={20} />
                        </SendButton>
                    </InputSection>
                </ChatContainer>
            )}
        </Container>
    );
}
