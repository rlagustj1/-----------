"use client";

import React, { useState } from "react";
import styled from "styled-components";
import { PageLayout, Content } from "@/components/common/PageLayout";
import { PageTitle } from "@/components/common/PageTitle";
import Search from "@/components/common/Search";
import { solveMathAction } from "@/actions/wolfram";
import { alert } from "mdui/functions/alert.js";

export default function CalculatorPage() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (query) => {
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

        <Placeholder>
          <Search placeholder="수식을 입력하세요" onSearch={handleSearch} />
        </Placeholder>
        {result && (
          <ResultArea>
            {loading ? (
              <mdui-progress-circular indeterminate></mdui-progress-circular>
            ) : (
              result.queryresult?.pods?.map((pod, i) => (
                <PodCard key={i} variant="filled">
                  <PodTitle>{pod.title}</PodTitle>

                  {pod.subpods?.map((sub, j) => (
                    <>
                      <PodImage
                        src={sub.img.src}
                        alt={sub.img.alt}
                        title={sub.img.title}
                      />

                      {sub.plaintext && <div>{sub.plaintext}</div>}

                      {j !== pod.subpods.length - 1 && <mdui-divider />}
                    </>
                  ))}
                </PodCard>
              ))
            )}
          </ResultArea>
        )}
      </Content>
    </PageLayout>
  );
}

// Existing Components (Adapted for Page)
const ResultArea = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
  gap: 24px;
  width: 100%;
`;

const PodCard = styled("mdui-card")`
  padding: 20px;
  width: 100%;
  background-color: rgb(var(--mdui-color-surface-container));
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-start;
`;

const PodImage = styled.img`
  background: white;
  max-width: 100%;
  background-color: white;
  padding: 4px 16px;
  border-radius: 8px;
`;

const PodTitle = styled.h4`
  font-size: 14px;
  font-weight: 600;
  color: rgb(var(--mdui-color-primary));
`;

const Placeholder = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: rgb(var(--mdui-color-on-surface-variant));
  gap: 16px;
  width: 100%;
`;
