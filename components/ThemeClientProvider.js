"use client";

import React, { useState, useEffect } from "react";
import { ThemeProvider } from "styled-components";
import { lightTheme, darkTheme } from "@/components/styles/Theme";
import GlobalStyle from "@/components/styles/GlobalStyle";
import styled from "styled-components";

const DashboardContainer = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: 40px 20px;
  min-height: 100vh;
`;

const DashboardHeader = styled.header`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 40px;
`;

const Brand = styled.h1`
  font-size: 2rem;
  font-weight: 700;
  background: linear-gradient(to right, #ffffff, var(--primary-color));
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  cursor: pointer;
  user-select: none;
`;

import { ButtonOutline } from "@/components/styles/SharedStyles";
import { Settings, Home, Sun, Moon } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";

export default function ThemeClientProvider({ children }) {
  const [themeMode, setThemeMode] = useState("dark");
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const saved = localStorage.getItem("theme");
    if (saved) setThemeMode(saved);
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    const nextTheme = themeMode === "light" ? "dark" : "light";
    setThemeMode(nextTheme);
    localStorage.setItem("theme", nextTheme);
  };

  const theme = themeMode === "light" ? lightTheme : darkTheme;

  if (!mounted) {
    return (
      <ThemeProvider theme={darkTheme}>
        <GlobalStyle />
        <div style={{ visibility: "hidden" }}>{children}</div>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <GlobalStyle />
      <DashboardContainer>
        <DashboardHeader>
          <Brand onClick={() => router.push("/")}>Antigravity</Brand>
          <div style={{ display: "flex", gap: "10px" }}>
            {pathname !== "/" && (
              <ButtonOutline
                onClick={() => router.push("/")}
                style={{ padding: "8px 16px" }}
              >
                <Home size={18} style={{ marginRight: "8px" }} /> 대시보드
              </ButtonOutline>
            )}
            <ButtonOutline onClick={toggleTheme} style={{ padding: "12px" }}>
              {themeMode === "light" ? <Moon size={18} /> : <Sun size={18} />}
            </ButtonOutline>
            <ButtonOutline style={{ padding: "12px" }}>
              <Settings size={18} />
            </ButtonOutline>
          </div>
        </DashboardHeader>
        {children}
      </DashboardContainer>
    </ThemeProvider>
  );
}
