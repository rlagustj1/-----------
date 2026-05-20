"use client";

import React, { useEffect, useRef, useState } from "react";
import katex from "katex";

export default function KatexRenderer({ equation, inline }) {
  const containerRef = useRef(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;
    try {
      katex.render(equation, containerRef.current, {
        displayMode: !inline,
        throwOnError: true,
        strict: false,
      });
      setError(false);
    } catch (e) {
      console.error("KaTeX rendering error:", e);
      setError(true);
    }
  }, [equation, inline]);

  if (error) {
    return (
      <span
        style={{
          color: "rgb(var(--mdui-color-error))",
          fontFamily: "monospace",
          fontSize: "0.85em",
        }}
      >
        {inline ? `$${equation}$` : `$$${equation}$$`}
      </span>
    );
  }

  return <span ref={containerRef} />;
}
