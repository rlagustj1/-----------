"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";

const AppContext = createContext();

export function AppWrapper({ children }) {
  const { data: session, status } = useSession();
  const [user, setUser] = useState(null);
  const [plan, setPlan] = useState("free"); // 'free' or 'premium'
  const [persona, setPersona] = useState("");
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [draft, setDraft] = useState(null);
  const [initialContent, setInitialContent] = useState("");
  const [keepItems, setKeepItems] = useState([]);
  const [recentHistory, setRecentHistory] = useState([]);
  const [conceptCards, setConceptCards] = useState([]);
  const [assistHistory, setAssistHistory] = useState([]);
  const [appTheme, setAppTheme] = useState("dark");

  // Sync NextAuth session with legacy user state for compatibility
  useEffect(() => {
    if (status === "authenticated" && session?.user) {
      setUser({
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
      });
    } else if (status === "unauthenticated") {
      setUser(null);
    }
  }, [session, status]);

  useEffect(() => {
    const savedKeep = localStorage.getItem("keepItems");
    try {
      if (savedKeep) setKeepItems(JSON.parse(savedKeep));
      else
        setKeepItems([
          { subject: "생명과학", title: "CRISPR 유전자 가위의 윤리" },
        ]);
    } catch (e) {
      setKeepItems([
        { subject: "생명과학", title: "CRISPR 유전자 가위의 윤리" },
      ]);
    }

    const savedHistory = localStorage.getItem("recentHistory");
    let parsedHistory = [];
    try {
      parsedHistory = savedHistory ? JSON.parse(savedHistory) : [];
    } catch (e) {
      parsedHistory = [];
    }

    if (parsedHistory.length === 0) {
      const sampleReport = {
        title: "인공지능 기술의 발전과 윤리적 가이드라인",
        date: new Date().toLocaleDateString(),
        subject: "사회",
        content: `
          <h1>인공지능 기술의 발전과 윤리적 가이드라인</h1>
          <p>최근 인공지능(AI) 기술이 급격히 발전함에 따라, 단순히 기술적인 성취를 넘어 이를 어떻게 윤리적으로 활용할 것인가에 대한 논의가 중요해지고 있습니다. 특히 생성형 AI의 등장은 저작권, 데이터 편향성, 그리고 책임 소재의 불분명함이라는 새로운 도전 과제를 던져주고 있습니다.</p>
          
          <h2>1. 알고리즘의 편향성과 공정성</h2>
          <p>AI는 학습된 데이터를 바탕으로 결과물을 내놓습니다. 만약 학습 데이터 자체에 특정 인종, 성별, 혹은 사회적 배경에 대한 편향이 섞여 있다면 AI 역시 차별적인 결과를 낼 수 있습니다. 이를 방지하기 위해 데이터 수집 단계부터 다양성과 공정성을 확보하는 것이 필수적입니다.</p>
          
          <h2>2. 책임 있는 개발과 투명성</h2>
          <p>AI가 내린 결정이 인간의 삶에 중대한 영향을 미칠 때, 그 결정의 근거가 무엇인지 설명할 수 있어야 합니다(XAI). '블랙박스'처럼 작동하는 AI는 신뢰를 얻기 어려우며, 오류가 발생했을 때 책임 소지를 가리기도 힘듭니다.</p>
          
          <h2>3. 결론: 상생을 위한 윤리</h2>
          <p>결론적으로 AI는 인간의 도구로서 존재해야 하며, 인간의 존엄성을 훼손하지 않는 범위 내에서 발전해야 합니다. 기술 개발자와 사용자 모두가 비판적인 사고를 견지하며 윤리적 가이드라인을 준수할 때, 비로소 AI는 인류의 진정한 동반자가 될 수 있을 것입니다.</p>
        `,
        draft: null,
      };
      setRecentHistory([sampleReport]);
    } else {
      setRecentHistory(parsedHistory);
    }

    const savedDraft = localStorage.getItem("currentDraft");
    try {
      if (savedDraft) setDraft(JSON.parse(savedDraft));
    } catch (e) {
      console.error("Failed to parse saved draft:", e);
    }

    const savedTopic = localStorage.getItem("currentTopic");
    try {
      if (savedTopic) setSelectedTopic(JSON.parse(savedTopic));
    } catch (e) {
      console.error("Failed to parse saved topic:", e);
    }

    const savedPersona = localStorage.getItem("userPersona");
    if (savedPersona) setPersona(savedPersona);

    const savedConcepts = localStorage.getItem("conceptCards");
    try {
      if (savedConcepts) setConceptCards(JSON.parse(savedConcepts));
    } catch (e) {
      console.error("Failed to parse concept cards:", e);
    }

    const savedAssist = localStorage.getItem("assistHistory");
    try {
      if (savedAssist) setAssistHistory(JSON.parse(savedAssist));
    } catch (e) {
      console.error("Failed to parse assist history:", e);
    }

    const savedTheme = localStorage.getItem("appTheme");
    if (savedTheme) {
      setAppTheme(savedTheme);
    } else if (window.matchMedia("(prefers-color-scheme: light)").matches) {
      setAppTheme("light");
    }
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
    if (selectedTopic)
      localStorage.setItem("currentTopic", JSON.stringify(selectedTopic));
  }, [selectedTopic]);

  useEffect(() => {
    localStorage.setItem("conceptCards", JSON.stringify(conceptCards));
  }, [conceptCards]);

  useEffect(() => {
    localStorage.setItem("assistHistory", JSON.stringify(assistHistory));
  }, [assistHistory]);

  useEffect(() => {
    localStorage.setItem("appTheme", appTheme);
  }, [appTheme]);

  const toggleTheme = () => {
    setAppTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const logout = () => {
    signOut({ callbackUrl: "/login" });
  };

  const value = {
    user,
    status, // useful for checking if session is loading
    logout,
    plan,
    setPlan,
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
    conceptCards,
    setConceptCards,
    assistHistory,
    setAssistHistory,
    appTheme,
    toggleTheme,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContent() {
  return useContext(AppContext);
}
