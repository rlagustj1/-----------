"use client";

import React, { useState } from "react";
import styled from "styled-components";
import { Search, Loader2 } from "lucide-react";
import { solveMathAction } from "@/actions/assist";
import { alert } from "mdui/functions/alert.js";

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  height: 650px;
  background: rgba(20, 20, 28, 0.6);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 24px;
  padding: 24px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
`;

const InputGroup = styled.form`
  display: flex;
  gap: 12px;
`;

const Input = styled.input`
  flex: 1;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 14px 16px;
  color: #fff;
  font-size: 1rem;
  outline: none;
  transition: all 0.2s;

  &:focus {
    border-color: #ff9f43;
    background: rgba(255, 255, 255, 0.08);
  }
`;

const Button = styled.button`
  padding: 0 24px;
  border-radius: 12px;
  background: linear-gradient(135deg, #ff9f43, #ff6b6b);
  border: none;
  color: white;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s;

  &:hover {
    transform: translateY(-2px);
    opacity: 0.9;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const ResultArea = styled.div`
  flex: 1;
  background: #fff;
  border-radius: 16px;
  padding: 20px;
  overflow-y: auto;
  color: #333;

  img {
    max-width: 100%;
    margin-bottom: 20px;
  }
`;

const Placeholder = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: rgba(255, 255, 255, 0.3);
  gap: 12px;

  p {
    font-size: 0.9rem;
  }
`;

export default function WolframSolver() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [appId, setAppId] = useState("");
  // Don't enforce hiding, just make it optional visually
  const [showKeyInput, setShowKeyInput] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setResult(null);

    try {
      const { data, error } = await solveMathAction(query, appId);

      if (error) {
        throw new Error(error);
      }

      setResult(data);
    } catch (err) {
      console.error(err);
      alert({
        headline: "오류",
        description: "오류 발생: " + err.message,
        confirmText: "확인",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container>
      <div style={{ marginBottom: 10 }}>
        <h2
          style={{
            fontSize: "1.2rem",
            fontWeight: 700,
            color: "#ff9f43",
            marginBottom: 4,
          }}
        >
          WolframAlpha Solver
        </h2>
        <p style={{ fontSize: "0.85rem", color: "rgba(255,255,255,0.5)" }}>
          복잡한 수식 계산, 미적분, 통계 분석을 수행합니다.
        </p>
      </div>

      <div style={{ marginBottom: 12 }}>
        <button
          type="button"
          onClick={() => setShowKeyInput(!showKeyInput)}
          style={{
            background: "none",
            border: "none",
            color: "rgba(255,255,255,0.4)",
            fontSize: "0.8rem",
            cursor: "pointer",
            padding: 0,
            textDecoration: "underline",
          }}
        >
          {showKeyInput
            ? "API Key 설정 숨기기"
            : "API Key 직접 입력하기 (App ID)"}
        </button>
      </div>

      {showKeyInput && (
        <Input
          placeholder="Wolfram App ID (예: XY7A2K-......)"
          value={appId}
          onChange={(e) => setAppId(e.target.value)}
          style={{
            marginBottom: 12,
            borderColor: appId
              ? "rgba(255,255,255,0.2)"
              : "rgba(255,255,255,0.1)",
          }}
        />
      )}

      <InputGroup onSubmit={handleSearch}>
        <Input
          placeholder="계산할 수식 입력 (예: integrate x^2 sin x dx)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Button type="submit" disabled={loading || !query}>
          {loading ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Search size={18} />
          )}
          Calculate
        </Button>
      </InputGroup>

      <ResultArea>
        {result ? (
          <div>
            {result.queryresult?.pods?.map((pod, i) => (
              <div key={i} style={{ marginBottom: 24 }}>
                <h4
                  style={{
                    fontSize: "0.9rem",
                    fontWeight: 700,
                    color: "#555",
                    marginBottom: 8,
                    borderLeft: "3px solid #ff9f43",
                    paddingLeft: 8,
                  }}
                >
                  {pod.title}
                </h4>
                {pod.subpods?.map((sub, j) => (
                  <div key={j}>
                    <img
                      src={sub.img.src}
                      alt={sub.img.alt}
                      title={sub.img.title}
                    />
                    {sub.plaintext && (
                      <div
                        style={{
                          fontSize: "0.85rem",
                          color: "#666",
                          marginTop: 4,
                        }}
                      >
                        {sub.plaintext}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <Placeholder>
            <Search size={48} style={{ opacity: 0.2 }} />
            <p>수식을 입력하면 결과가 여기에 표시됩니다.</p>
            {!appId && (
              <p style={{ fontSize: "0.75rem", opacity: 0.5 }}>
                (API Key가 서버에 설정되어 있지 않으면 오류가 발생할 수
                있습니다)
              </p>
            )}
          </Placeholder>
        )}
      </ResultArea>
    </Container>
  );
}
