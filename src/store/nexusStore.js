import { create } from "zustand";

export const useNexusStore = create((set) => ({
  wiki: { title: "", sections: [] },
  nodes: [],
  edges: [],
  messages: [],

  // AI 응답을 받아 상태 동기화
  syncWithAI: (data) =>
    set((state) => ({
      wiki: data.wiki || state.wiki,
      nodes: data.graph?.nodes || state.nodes,
      edges: data.graph?.edges || state.edges,
    })),

  addMessage: (msg) =>
    set((state) => ({
      messages: [...state.messages, msg],
    })),

  resetStore: () =>
    set({
      wiki: { title: "", sections: [] },
      nodes: [],
      edges: [],
      messages: [],
    }),
}));
