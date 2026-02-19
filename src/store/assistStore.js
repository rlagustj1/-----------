import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useAssistStore = create(
  persist(
    (set) => ({
      assistHistory: [],
      setAssistHistory: (history) => set({ assistHistory: history }),
    }),
    {
      name: "assist-storage",
    },
  ),
);
