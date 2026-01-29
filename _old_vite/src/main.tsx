import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";

// Polyfill global for older libraries like react-quill
// @ts-expect-error - Global storage for Quill
window.global = window;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
