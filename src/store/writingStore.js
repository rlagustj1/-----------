import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useWritingStore = create(
  persist(
    (set) => ({
      draft: null,
      selectedTopic: null,
      initialContent: "",

      setDraft: (draft) => set({ draft }),
      setSelectedTopic: (topic) => set({ selectedTopic: topic }),
      setInitialContent: (content) => set({ initialContent: content }),
    }),
    {
      name: "writing-storage",
      partialize: (state) => ({
        draft: state.draft,
        selectedTopic: state.selectedTopic,
      }),
    },
  ),
);
