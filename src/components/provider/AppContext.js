"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import { getUserPersona } from "@/app/onereport/_actions/user";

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
  const [conceptCards, setConceptCards] = useState([]);
  const [assistHistory, setAssistHistory] = useState([]);
  const [appTheme, setAppTheme] = useState("dark");

  // Sync NextAuth session with legacy user state for compatibility
  useEffect(() => {
    if (status === "authenticated" && session?.user) {
      setUser({
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
      });
    } else if (status === "unauthenticated") {
      setUser(null);
    }
  }, [session, status]);

  // Load persona from DB
  useEffect(() => {
    async function initPersona() {
      if (user?.id) {
        const { data } = await getUserPersona(user.id);
        if (data) setPersona(data);
      }
    }
    initPersona();
  }, [user?.id]);

  useEffect(() => {
    const savedKeep = localStorage.getItem("keepItems");
    try {
      if (savedKeep) setKeepItems(JSON.parse(savedKeep));
      else setKeepItems([]);
    } catch (e) {
      setKeepItems([]);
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

    // const savedPersona = localStorage.getItem("userPersona");
    // if (savedPersona) setPersona(savedPersona);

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
