"use client";

import React, { useState, useEffect } from "react";
import { ThemeProvider } from "styled-components";
import { lightTheme, darkTheme } from "@/components/styles/Theme";
import GlobalStyle from "@/components/styles/GlobalStyle";
import styled from "styled-components";

import { ButtonOutline } from "@/components/styles/SharedStyles";
import { Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function ThemeClientProvider({ children }) {
  const theme = darkTheme;
  const pathname = usePathname();
  const isConcept = pathname?.startsWith("/concept");

  return (
    <ThemeProvider theme={theme}>
      <GlobalStyle />
      <DashboardContainer>
        <DashboardHeader>
          <BrandLink href="/">
            <BrandDot $concept={isConcept} />
            Originex
          </BrandLink>

          <div style={{ display: "flex", gap: 8 }}>
            <ButtonOutline style={{ padding: 12 }}>
              <Settings size={16} />
            </ButtonOutline>
          </div>
        </DashboardHeader>

        {children}
      </DashboardContainer>
    </ThemeProvider>
  );
}

const DashboardContainer = styled.div`
  min-height: 100vh;
  display: flex;
  flex-direction: column;

  @media (max-width: 768px) {
    padding: 0 24px;
  }
`;

const DashboardHeader = styled.header`
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 96px;
  padding: 0 32px;
`;

const BrandDot = styled.span`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${(p) => p.$concept
    ? "linear-gradient(135deg, #a29bfe, #6c5ce7)"
    : "linear-gradient(135deg, #00d2ff, #0984e3)"};
  box-shadow: ${(p) => p.$concept
    ? "0 0 8px rgba(108, 92, 231, 0.5)"
    : "0 0 8px rgba(0, 210, 255, 0.5)"};
  transition: all 0.3s ease;
`;

const BrandLink = styled(Link)`
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  font-size: 1.25rem;
  font-weight: 700;
  letter-spacing: -0.03em;
  color: rgba(255, 255, 255, 0.85);
  transition: all 0.25s ease;

  &:hover {
    color: #fff;

    ${BrandDot} {
      transform: scale(1.3);
    }
  }
`;

