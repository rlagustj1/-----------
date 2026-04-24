"use client";

import { useEffect } from "react";
import { setColorScheme, setTheme } from "mdui";
import { useAppContent } from "./AppContext";
import "mdui";

export default function M3Config() {
  const { appTheme } = useAppContent();

  useEffect(() => {
    setTheme(appTheme);
    setColorScheme("#b0c6ff");
    // color-scheme 동적 설정 (기존 GlobalStyle.js에서 이관)
    document.documentElement.style.colorScheme = appTheme || "light";
  }, [appTheme]);

  return null;
}
