import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export const useThemeStore = create(
  persist(
    (set) => ({
      appTheme: "dark",
      toggleTheme: () =>
        set((state) => ({
          appTheme: state.appTheme === "dark" ? "light" : "dark",
        })),
      setAppTheme: (theme) => set({ appTheme: theme }),
    }),
    {
      name: "theme-storage", // Changed from appTheme to avoid conflict with legacy raw string storage
      // If we wanted to preserve exact old behavior, we'd need custom storage, but standardizing is better.
    },
  ),
);
