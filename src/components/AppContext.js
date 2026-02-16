"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

const AppContext = createContext();

export function AppWrapper({ children }) {
  const [persona, setPersona] = useState("");
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [draft, setDraft] = useState(null);
  const [initialContent, setInitialContent] = useState("");
  const [keepItems, setKeepItems] = useState([]);
  const [recentHistory, setRecentHistory] = useState([
    {
      title: "인공지능의 윤리적 쟁점",
      date: "2024.03.20",
      content:
        "<h1>인공지능의 윤리적 쟁점</h1><p>AI의 발전과 함께 대두되는...</p>",
    },
    { title: "기후 변화와 미세 플라스틱", date: "2024.03.18" },
    { title: "조선 정조의 개혁 정치", date: "2024.03.15" },
  ]);

  useEffect(() => {
    const savedKeep = localStorage.getItem("keepItems");
    if (savedKeep) setKeepItems(JSON.parse(savedKeep));
    else
      setKeepItems([
        { subject: "생명과학", title: "CRISPR 유전자 가위의 윤리" },
      ]);

    // Load recentHistory
    const savedHistory = localStorage.getItem("recentHistory");
    if (savedHistory) {
      setRecentHistory(JSON.parse(savedHistory));
    }

    // Load active session state
    const savedDraft = localStorage.getItem("currentDraft");
    if (savedDraft) setDraft(JSON.parse(savedDraft));

    const savedTopic = localStorage.getItem("currentTopic");
    if (savedTopic) setSelectedTopic(JSON.parse(savedTopic));
  }, []);

  useEffect(() => {
    localStorage.setItem("keepItems", JSON.stringify(keepItems));
  }, [keepItems]);

  useEffect(() => {
    localStorage.setItem("recentHistory", JSON.stringify(recentHistory));
  }, [recentHistory]);

  useEffect(() => {
    if (draft) localStorage.setItem("currentDraft", JSON.stringify(draft));
  }, [draft]);

  useEffect(() => {
    if (selectedTopic) localStorage.setItem("currentTopic", JSON.stringify(selectedTopic));
  }, [selectedTopic]);

  const value = {
    persona,
    setPersona,
    selectedTopic,
    setSelectedTopic,
    draft,
    setDraft,
    initialContent,
    setInitialContent,
    keepItems,
    setKeepItems,
    recentHistory,
    setRecentHistory,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContent() {
  return useContext(AppContext);
}
