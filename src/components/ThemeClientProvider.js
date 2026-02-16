"use client";

import React, { useState, useEffect } from "react";
import { ThemeProvider } from "styled-components";
import { lightTheme, darkTheme } from "@/components/styles/Theme";
import GlobalStyle from "@/components/styles/GlobalStyle";
import styled from "styled-components";

import { ButtonOutline } from "@/components/styles/SharedStyles";
import { useAppContent } from "@/components/AppContext";
import SubscriptionModal from "@/components/SubscriptionModal";
import { Settings, Crown, Gem } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function ThemeClientProvider({ children }) {
  const theme = darkTheme;
  const pathname = usePathname();
  const isConcept = pathname?.startsWith("/concept");
  const { plan } = useAppContent();
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <ThemeProvider theme={theme}>
      <GlobalStyle />
      <DashboardContainer>
        <DashboardHeader>
          <BrandLink href="/">
            <BrandDot $concept={isConcept} />
            Originex
          </BrandLink>

          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <ButtonOutline
              onClick={() => setIsModalOpen(true)}
              style={{
                padding: "8px 16px",
                display: "flex",
                alignItems: "center",
                gap: 8,
                borderColor:
                  plan === "premium"
                    ? "rgba(0, 206, 201, 0.4)"
                    : "rgba(255, 255, 255, 0.1)",
                background:
                  plan === "premium" ? "rgba(0, 206, 201, 0.1)" : "transparent",
              }}
            >
              {plan === "premium" ? (
                <>
                  <Crown
                    size={16}
                    color="#00cec9"
                    fill="rgba(0, 206, 201, 0.2)"
                  />
                  <span
                    style={{
                      fontSize: "0.9rem",
                      fontWeight: 600,
                      color: "#00cec9",
                    }}
                  >
                    Premium
                  </span>
                </>
              ) : (
                <>
                  <Gem size={16} color="#74b9ff" />
                  <span style={{ fontSize: "0.9rem", color: "#fff" }}>
                    Upgrade
                  </span>
                </>
              )}
            </ButtonOutline>
          </div>
        </DashboardHeader>

        {children}

        {isModalOpen && (
          <SubscriptionModal onClose={() => setIsModalOpen(false)} />
        )}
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
  background: ${(p) =>
    p.$concept
      ? "linear-gradient(135deg, #a29bfe, #6c5ce7)"
      : "linear-gradient(135deg, #00d2ff, #0984e3)"};
  box-shadow: ${(p) =>
    p.$concept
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
