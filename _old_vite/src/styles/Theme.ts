export interface Theme {
  colors: {
    bg: string;
    bgGradient: string;
    surface: string;
    surfaceBorder: string;
    primary: string;
    secondary: string;
    accent: string;
    textPrimary: string;
    textSecondary: string;
    shadow: string;
  };
}

export const darkTheme: Theme = {
  colors: {
    bg: "#050508",
    bgGradient: "radial-gradient(circle at 50% 50%, #1a1a2e 0%, #050508 100%)",
    surface: "rgba(255, 255, 255, 0.05)",
    surfaceBorder: "rgba(255, 255, 255, 0.1)",
    primary: "#00d2ff",
    secondary: "#9d50bb",
    accent: "#00f2fe",
    textPrimary: "#ffffff",
    textSecondary: "rgba(255, 255, 255, 0.6)",
    shadow: "0 8px 32px 0 rgba(0, 0, 0, 0.37)",
  },
};

export const lightTheme: Theme = {
  colors: {
    bg: "#f8f9fa",
    bgGradient: "radial-gradient(circle at 50% 50%, #ffffff 0%, #f0f2f5 100%)",
    surface: "rgba(255, 255, 255, 0.8)",
    surfaceBorder: "rgba(0, 0, 0, 0.12)",
    primary: "#00b4db",
    secondary: "#6a11cb",
    accent: "#00c6ff",
    textPrimary: "#102a43",
    textSecondary: "#486581",
    shadow: "0 8px 32px 0 rgba(31, 38, 135, 0.07)",
  },
};
