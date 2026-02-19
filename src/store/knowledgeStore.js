import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useKnowledgeStore = create(
  persist(
    (set) => ({
      keepItems: [],
      conceptCards: [],

      setKeepItems: (items) => set({ keepItems: items }),
      setConceptCards: (cards) => set({ conceptCards: cards }),
    }),
    {
      name: "knowledge-storage",
    },
  ),
);
