"use client";

import React, { useState } from "react";
import styled from "styled-components";
import { PageLayout, Content } from "@/components/common/PageLayout";
import { PageTitle } from "@/components/common/PageTitle";
import Search from "@/components/common/Search";
import { useAppContent } from "@/components/provider/AppContext";
import { solveMathAction } from "@/actions/wolfram";
import { alert } from "mdui/functions/alert.js";

export default function CalculatorPage() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e) => {
    e?.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setResult(null);

    try {
      const { data, error } = await solveMathAction(query);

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
    <PageLayout>
      <Content>
        <PageTitle>공학용 계산 (WolframAlpha)</PageTitle>

        <div style={{ maxWidth: "800px", margin: "0 auto" }}>
          <form
            onSubmit={handleSearch}
            style={{ display: "flex", gap: 10, alignItems: "center" }}
          >
            <mdui-text-field
              icon="calculate--outlined"
              placeholder="계산할 수식 입력 (예: integrate x^2 sin x dx)"
              value={query}
              onInput={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch(e)}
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
                            whiteSpace: "pre-wrap",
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
                <p style={{ fontSize: "0.8rem", opacity: 0.5 }}>
                  (API Key가 서버에 설정되어 있지 않으면 오류가 발생할 수
                  있습니다)
                </p>
              </Placeholder>
            )}
          </ResultArea>
        </div>
      </Content>
    </PageLayout>
  );
}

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
