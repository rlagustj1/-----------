"use client";

import { createGlobalStyle } from "styled-components";

const styled = { createGlobalStyle };

const GlobalStyle = styled.createGlobalStyle`
  :root {
    font-family:
      "Pretendard Variable",
      Pretendard,
      -apple-system,
      BlinkMacSystemFont,
      system-ui,
      Roboto,
      "Helvetica Neue",
      "Segoe UI",
      "Apple SD Gothic Neo",
      "Noto Sans KR",
      "Malgun Gothic",
      "Apple Color Emoji",
      "Segoe UI Emoji",
      "Segoe UI Symbol",
      sans-serif;

    color-scheme: ${({ $theme }) => $theme || "light"};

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
    font-weight: 400;

    &:not(mdui-icon) {
      line-height: 1.4;
    }
  }

  body {
    min-height: 100vh;
    background: rgb(var(--mdui-color-surface));
    background-attachment: fixed;
    overflow-x: hidden;
    color: rgb(var(--mdui-color-on-surface));
  }

  button {
    cursor: pointer;
    font-family: inherit;
  }

  h1,
  h2,
  h3,
  h4,
  h5,
  h6 {
    font-size: inherit;
    font-weight: inherit;
    color: inherit;
  }

  a {
    text-decoration: none;
    color: currentColor;
  }

  ::-webkit-scrollbar {
    width: 8px;
  }

  ::-webkit-scrollbar-track {
    background: transparent;
  }

  ::-webkit-scrollbar-thumb {
    background: rgb(var(--mdui-color-on-surface));
    border-radius: 10px;
  }

  ::-webkit-scrollbar-thumb:hover {
    background: rgb(var(--mdui-color-primary));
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
    /* animation: spin 1s linear infinite; */
  }
`;

export default GlobalStyle;
