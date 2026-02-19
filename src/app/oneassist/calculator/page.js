"use client";

import React, { useState } from "react";
import styled from "styled-components";
import { PageLayout, Content } from "@/components/common/PageLayout";
import { PageTitle } from "@/components/common/PageTitle";
import { Search } from "lucide-react";

// Existing Components (Adapted for Page)
const ResultArea = styled.div`
  margin-top: 24px;
  display: flex;
  flex-direction: column;
  gap: 24px;
`;

const PodCard = styled("mdui-card")`
  padding: 20px;
  width: 100%;
`;

const PodTitle = styled.h4`
  font-size: 1rem;
  font-weight: 700;
  margin-bottom: 12px;
  border-left: 4px solid rgb(var(--mdui-color-primary));
  padding-left: 10px;
  color: rgb(var(--mdui-color-on-surface));
`;

const SubPod = styled.div`
  margin-bottom: 16px;
  
  img {
    max-width: 100%;
    border-radius: 8px;
    background: white; /* Wolfram images often have transparent bg which looks bad on dark mode */
    padding: 8px;
  }
`;

const Placeholder = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 400px;
  color: rgb(var(--mdui-color-on-surface-variant));
  gap: 16px;
  opacity: 0.6;

  p {
    font-size: 1rem;
  }
`;

export default function CalculatorPage() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [appId, setAppId] = useState("");
  const [showKeyInput, setShowKeyInput] = useState(false);

  const handleSearch = async (e) => {
    e?.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setResult(null);

    // Build query params
    let apiUrl = `/api/assist/wolfram?input=${encodeURIComponent(query)}`;
    if (appId) {
      apiUrl += `&bp=${appId}`;
    }

    try {
      const res = await fetch(apiUrl);
      const data = await res.json();

      if (data.error) throw new Error(data.error);

      setResult(data);
    } catch (err) {
      console.error(err);
      alert("오류 발생: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageLayout>
      <Content>
        <PageTitle>공학용 계산 (WolframAlpha)</PageTitle>

        <div style={{ maxWidth: "800px", margin: "0 auto" }}>
          <div style={{ marginBottom: 20, textAlign: "right" }}>
            <mdui-button
              variant="text"
              onClick={() => setShowKeyInput(!showKeyInput)}
            >
              {showKeyInput ? "API Key 설정 숨기기" : "API Key 직접 입력하기 (App ID)"}
            </mdui-button>
          </div>

          {showKeyInput && (
            <mdui-text-field
              label="Wolfram App ID (예: XY7A2K-......)"
              value={appId}
              onInput={(e) => setAppId(e.target.value)}
              style={{ marginBottom: 20, width: "100%" }}
            ></mdui-text-field>
          )}

          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <mdui-text-field
              icon="calculate--outlined"
              placeholder="계산할 수식 입력 (예: integrate x^2 sin x dx)"
              value={query}
              onInput={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch(e)}
              style={{ flex: 1 }}
            ></mdui-text-field>
            <mdui-button
              onClick={handleSearch}
              loading={loading}
              icon="search--outlined"
            >
              Calculate
            </mdui-button>
          </form>

          <ResultArea>
            {result ? (
              result.queryresult?.pods?.map((pod, i) => (
                <PodCard key={i} variant="outlined">
                  <PodTitle>{pod.title}</PodTitle>
                  {pod.subpods?.map((sub, j) => (
                    <SubPod key={j}>
                      <img
                        src={sub.img.src}
                        alt={sub.img.alt}
                        title={sub.img.title}
                      />
                      {sub.plaintext && (
                        <div
                          style={{
                            fontSize: "0.9rem",
                            marginTop: 8,
                            opacity: 0.8,
                            whiteSpace: "pre-wrap"
                          }}
                        >
                          {sub.plaintext}
                        </div>
                      )}
                    </SubPod>
                  ))}
                </PodCard>
              ))
            ) : (
              <Placeholder>
                <Search size={64} />
                <p>수식을 입력하면 결과가 여기에 표시됩니다.</p>
                {!appId && (
                  <p style={{ fontSize: "0.8rem", opacity: 0.5 }}>
                    (API Key가 서버에 설정되어 있지 않으면 오류가 발생할 수 있습니다)
                  </p>
                )}
              </Placeholder>
            )}
          </ResultArea>
        </div>
      </Content>
    </PageLayout>
  );
}
