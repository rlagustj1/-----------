"use client";

import React, { useState } from "react";
import GlobalStyle from "@/components/styles/GlobalStyle";
import { useAppContent } from "@/components/provider/AppContext";
import SubscriptionModal from "@/components/SubscriptionModal";

export default function ThemeClientProvider({ children }) {
  const { appTheme } = useAppContent();
  // const pathname = usePathname(); 삭제됨 (미사용)
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <GlobalStyle $theme={appTheme} />
      {/* <DashboardHeader>
 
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
        </DashboardHeader> */}

      {children}

      {isModalOpen && (
        <SubscriptionModal onClose={() => setIsModalOpen(false)} />
      )}
    </>
  );
}
