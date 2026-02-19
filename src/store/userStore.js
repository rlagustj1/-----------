import { create } from "zustand";

export const useUserStore = create((set) => ({
  plan: "free",
  persona: "",

  setPlan: (plan) => set({ plan }),
  setPersona: (persona) => set({ persona }),
}));
