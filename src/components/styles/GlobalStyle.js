"use client";

import { createGlobalStyle } from "styled-components";

const GlobalStyle = createGlobalStyle`
  @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard@dist/web/static/pretendard.css');

  :root {
    --bg-color: ${(props) => props.theme.colors.bg};
    --surface-color: ${(props) => props.theme.colors.surface};
    --surface-border: ${(props) => props.theme.colors.surfaceBorder};
    --primary-color: ${(props) => props.theme.colors.primary};
    --secondary-color: ${(props) => props.theme.colors.secondary};
    --accent-color: ${(props) => props.theme.colors.accent};
    --text-primary: ${(props) => props.theme.colors.textPrimary};
    --text-secondary: ${(props) => props.theme.colors.textSecondary};
    --glass-blur: blur(12px);
    --box-shadow: ${(props) => props.theme.colors.shadow};

    font-family: "Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, system-ui, Roboto, 
    "Helvetica Neue", "Segoe UI", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", sans-serif;
    line-height: 1.5;
    font-weight: 400;

    color-scheme: ${(props) => (props.theme.colors.textPrimary === "#ffffff" ? "dark" : "light")};
    color: var(--text-primary);
    background-color: var(--bg-color);

    font-synthesis: none;
    text-rendering: optimizeLegibility;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    letter-spacing: -0.02em;
  }

  body {
    min-height: 100vh;
    background: ${(props) => props.theme.colors.bgGradient};
    background-attachment: fixed;
    overflow-x: hidden;
    color: var(--text-primary);
    transition: background 0.3s ease, color 0.3s ease;
  }

  button {
    cursor: pointer;
    transition: 0.3s;
    font-family: inherit;
  }

  h1,
  h2,
  h3, h4, h5, h6 {
    font-size: inherit;
    font-weight: inherit;
    color: inherit;
  }

  ::-webkit-scrollbar {
    width: 8px;
  }

  ::-webkit-scrollbar-track {
    background: transparent;
  }

  ::-webkit-scrollbar-thumb {
    background: ${(props) => props.theme.colors.surfaceBorder};
    border-radius: 10px;
  }

  ::-webkit-scrollbar-thumb:hover {
    background: ${(props) => props.theme.colors.primary}44;
  }

  @keyframes spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }

  .animate-spin {
    animation: spin 1s linear infinite;
  }

  a {
    color: currentColor;
  }
`;

export default GlobalStyle;
