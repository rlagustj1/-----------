import { create } from "zustand";

export const useUserStore = create((set) => ({
  plan: "free",

  setPlan: (plan) => set({ plan }),
}));
