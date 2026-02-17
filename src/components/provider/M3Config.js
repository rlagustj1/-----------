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
  }, [appTheme]);

  return null;
}
