"use client";

import React, { createContext, useContext, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import { getUserPersona } from "@/app/onereport/_actions/user";
import { getIdeas } from "@/app/onereport/_actions/idea";
import { useThemeStore } from "@/store/themeStore";
import { useWritingStore } from "@/store/writingStore";
import { useKnowledgeStore } from "@/store/knowledgeStore";
import { useAssistStore } from "@/store/assistStore";
import { useUserStore } from "@/store/userStore";

const AppContext = createContext();

export function AppWrapper({ children }) {
  const { data: session, status } = useSession();
  const setPersona = useUserStore((state) => state.setPersona);

  // Sync NextAuth session with legacy user state for compatibility
  const user =
    status === "authenticated" && session?.user
      ? {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
          image: session.user.image,
        }
      : null;

  // Load persona and ideas from DB
  useEffect(() => {
    async function initUserData() {
      if (user?.id) {
        // Persona
        getUserPersona(user.id).then(({ data }) => {
          if (data) setPersona(data);
        });

        // Ideas (keepItems)
        getIdeas(user.id).then(({ data }) => {
          if (data) useKnowledgeStore.getState().setKeepItems(data);
        });
      }
    }
    initUserData();
  }, [user?.id, setPersona]);

  // Migration for legacy localStorage keys
  useEffect(() => {
    // 1. Theme
    const oldTheme = localStorage.getItem("appTheme");
    if (oldTheme) {
      // If it's a simple string like "dark" or "light", migrate it
      if (oldTheme === "dark" || oldTheme === "light") {
        useThemeStore.getState().setAppTheme(oldTheme);
      }
      localStorage.removeItem("appTheme");
    } else {
      // If no theme and no store state (handled by persist), check system pref?
      // Zustand persist with default 'dark' handles it.
      // If we want system pref fallback strictly:
      if (
        !localStorage.getItem("theme-storage") &&
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-color-scheme: light)").matches
      ) {
        useThemeStore.getState().setAppTheme("light");
      }
    }

    // 2. Writing (Draft & Topic)
    const oldDraft = localStorage.getItem("currentDraft");
    if (oldDraft) {
      try {
        const draft = JSON.parse(oldDraft);
        if (draft) useWritingStore.getState().setDraft(draft);
      } catch (e) {}
      localStorage.removeItem("currentDraft");
    }

    const oldTopic = localStorage.getItem("currentTopic");
    if (oldTopic) {
      try {
        const topic = JSON.parse(oldTopic);
        if (topic) useWritingStore.getState().setSelectedTopic(topic);
      } catch (e) {}
      localStorage.removeItem("currentTopic");
    }

    // 3. Knowledge (Keep & Concepts)
    const oldKeep = localStorage.getItem("keepItems");
    if (oldKeep) {
      try {
        const items = JSON.parse(oldKeep);
        if (Array.isArray(items) && items.length > 0) {
          useKnowledgeStore.getState().setKeepItems(items);
        }
      } catch (e) {}
      localStorage.removeItem("keepItems");
    }

    const oldConcepts = localStorage.getItem("conceptCards");
    if (oldConcepts) {
      try {
        const cards = JSON.parse(oldConcepts);
        if (Array.isArray(cards) && cards.length > 0) {
          useKnowledgeStore.getState().setConceptCards(cards);
        }
      } catch (e) {}
      localStorage.removeItem("conceptCards");
    }

    // 4. Assist History
    const oldAssist = localStorage.getItem("assistHistory");
    if (oldAssist) {
      try {
        const history = JSON.parse(oldAssist);
        if (Array.isArray(history) && history.length > 0) {
          useAssistStore.getState().setAssistHistory(history);
        }
      } catch (e) {}
      localStorage.removeItem("assistHistory");
    }
  }, []);

  const logout = () => {
    signOut({ callbackUrl: "/login" });
  };

  const value = {
    user,
    status, // useful for checking if session is loading
    logout,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContent() {
  const context = useContext(AppContext);
  const themeStore = useThemeStore();
  const writingStore = useWritingStore();
  const knowledgeStore = useKnowledgeStore();
  const assistStore = useAssistStore();
  const userStore = useUserStore();

  return {
    ...context,
    ...themeStore,
    ...writingStore,
    ...knowledgeStore,
    ...assistStore,
    ...userStore,
  };
}
