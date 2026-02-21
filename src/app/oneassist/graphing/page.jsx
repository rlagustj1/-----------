"use client";

import React, { useEffect, useRef } from "react";
import styled from "styled-components";
import { PageLayout, Content } from "@/components/common/PageLayout";
import { PageTitle } from "@/components/common/PageTitle";

export default function GraphingPage() {
  const calculatorRef = useRef(null);
  const elementRef = useRef(null);

  useEffect(() => {
    // Check if script is already loaded
    if (window.Desmos && elementRef.current && !calculatorRef.current) {
      calculatorRef.current = window.Desmos.GraphingCalculator(
        elementRef.current,
        {
          expressions: true,
          settingsMenu: true,
          zoomButtons: true,
          lockViewport: false,
        },
      );
      return;
    }

    // Load script dynamically
    const script = document.createElement("script");
    script.src =
      "https://www.desmos.com/api/v1.9/calculator.js?apiKey=dcb31709b452b1cf9dc26972add0fda6";
    script.async = true;
    script.onload = () => {
      if (elementRef.current && window.Desmos) {
        calculatorRef.current = window.Desmos.GraphingCalculator(
          elementRef.current,
          {
            expressions: true,
            settingsMenu: true,
            zoomButtons: true,
            lockViewport: false,
          },
        );
      }
    };
    document.body.appendChild(script);

    return () => {
      if (calculatorRef.current) {
        calculatorRef.current.destroy();
        calculatorRef.current = null;
      }
      // Ideally remove script but it's tricky with async loading
    };
  }, []);

  return (
    <PageLayout>
      <Content>
        <PageTitle>그래프 (Desmos)</PageTitle>
        <GraphContainer ref={elementRef} />
      </Content>
    </PageLayout>
  );
}

const GraphContainer = styled.div`
  height: calc(100vh - 180px);
  background: white;
  border-radius: 20px;
  overflow: hidden;
  position: relative;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  margin-top: 16px;
  width: 100%;
`;
