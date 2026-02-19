"use client";

import styled, { keyframes } from "styled-components";

/* ── Animations ─────────────────────────────── */
export const fadeIn = keyframes`
  from { opacity: 0; transform: translateY(12px); }
  to   { opacity: 1; transform: translateY(0); }
`;
export const pulse = keyframes`
  0%, 100% { opacity: 0.6; }
  50%      { opacity: 1; }
`;
export const shimmer = keyframes`
  0%   { background-position: -200% 0; }
  100% { background-position: 200% 0; }
`;
export const float = keyframes`
  0%, 100% { transform: translateY(0); }
  50%      { transform: translateY(-6px); }
`;

/* ── Layout ─────────────────────────────────── */
export const PageWrapper = styled.div`
  display: flex;
  flex: 1;
  height: calc(100vh - 96px);
  overflow: hidden;
  gap: 1px;
  background: rgba(255, 255, 255, 0.03);
`;

export const Panel = styled.section`
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  background: rgba(6, 6, 16, 0.85);
  position: relative;
`;

export const LeftPanel = styled(Panel)`
  flex: 0 0 320px;
`;
export const CenterPanel = styled(Panel)`
  flex: 1 1 auto;
`;
export const RightPanel = styled(Panel)`
  flex: 0 0 380px;
`;

export const PanelHeader = styled.div`
  padding: 18px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-shrink: 0;

  h3 {
    font-size: 0.8rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: rgba(255, 255, 255, 0.4);
    display: flex;
    align-items: center;
    gap: 8px;
  }
`;

export const PanelBody = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 16px;
`;

/* ── Concept Entry ────────────────────────── */
export const EntryScreen = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 32px;
  animation: ${fadeIn} 0.6s ease;
`;

export const EntryTitle = styled.h1`
  font-size: 2.8rem;
  font-weight: 800;
  letter-spacing: -0.04em;
  background: linear-gradient(135deg, #a29bfe 0%, #6c5ce7 40%, #00cec9 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  text-align: center;
  line-height: 1.2;
`;

export const EntrySubtitle = styled.p`
  font-size: 1rem;
  color: rgba(255, 255, 255, 0.4);
  text-align: center;
  max-width: 480px;
  line-height: 1.7;
`;

export const SearchBox = styled.form`
  display: flex;
  gap: 0;
  width: 100%;
  max-width: 560px;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.04);
  transition: border-color 0.3s;

  &:focus-within {
    border-color: rgba(108, 92, 231, 0.5);
    box-shadow: 0 0 24px rgba(108, 92, 231, 0.15);
  }

  input {
    flex: 1;
    padding: 16px 20px;
    background: transparent;
    border: none;
    color: #fff;
    font-size: 1.05rem;
    outline: none;
    &::placeholder {
      color: rgba(255, 255, 255, 0.25);
    }
  }

  button {
    padding: 16px 28px;
    background: linear-gradient(135deg, #6c5ce7, #a29bfe);
    border: none;
    color: #fff;
    font-weight: 700;
    font-size: 0.9rem;
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    transition: opacity 0.2s;
    &:hover {
      opacity: 0.85;
    }
    &:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
  }
`;

/* ── Chat ─────────────────────────────────── */
export const ChatArea = styled.div`
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 20px;
`;

export const ChatBubble = styled.div`
  max-width: 85%;
  padding: 14px 18px;
  border-radius: 18px;
  font-size: 0.92rem;
  line-height: 1.7;
  animation: ${fadeIn} 0.3s ease;
  white-space: pre-wrap;
  word-break: break-word;

  ${(p) =>
    p.$role === "user"
      ? `
    align-self: flex-end;
    background: linear-gradient(135deg, #6c5ce7, #a29bfe);
    color: #fff;
    border-bottom-right-radius: 4px;
  `
      : `
    align-self: flex-start;
    background: rgba(255,255,255,0.06);
    color: rgba(255,255,255,0.88);
    border: 1px solid rgba(255,255,255,0.06);
    border-bottom-left-radius: 4px;
  `}
`;

export const ChatInputBar = styled.form`
  display: flex;
  gap: 8px;
  padding: 14px 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  flex-shrink: 0;

  input {
    flex: 1;
    padding: 12px 16px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.08);
    color: #fff;
    font-size: 0.9rem;
    outline: none;
    transition: border-color 0.2s;
    &:focus {
      border-color: rgba(108, 92, 231, 0.5);
    }
    &::placeholder {
      color: rgba(255, 255, 255, 0.25);
    }
  }

  button {
    padding: 12px 18px;
    border-radius: 12px;
    background: linear-gradient(135deg, #6c5ce7, #a29bfe);
    border: none;
    color: #fff;
    font-weight: 600;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 6px;
    transition: opacity 0.2s;
    &:hover {
      opacity: 0.85;
    }
    &:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
  }
`;

/* ── Resource Cards ───────────────────────── */
export const ResourceCard = styled.div`
  padding: 14px 16px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  margin-bottom: 10px;
  cursor: pointer;
  transition: all 0.25s ease;
  animation: ${fadeIn} 0.4s ease both;
  animation-delay: ${(p) => (p.$i || 0) * 0.06}s;

  &:hover {
    border-color: rgba(108, 92, 231, 0.4);
    background: rgba(108, 92, 231, 0.06);
    transform: translateX(4px);
  }

  .rc-type {
    font-size: 0.65rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    font-weight: 700;
    margin-bottom: 6px;
    color: ${(p) =>
      p.$type === "video"
        ? "#fdcb6e"
        : p.$type === "article"
          ? "#00cec9"
          : "#a29bfe"};
  }

  .rc-title {
    font-size: 0.88rem;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.85);
    margin-bottom: 4px;
  }

  .rc-guide {
    font-size: 0.78rem;
    color: rgba(255, 255, 255, 0.4);
    line-height: 1.5;
  }
`;

/* ── Roadmap ──────────────────────────────── */
export const RoadmapStep = styled.div`
  display: flex;
  gap: 12px;
  padding: 12px 0;
  animation: ${fadeIn} 0.4s ease both;
  animation-delay: ${(p) => (p.$i || 0) * 0.08}s;

  .step-num {
    width: 28px;
    height: 28px;
    border-radius: 8px;
    background: linear-gradient(135deg, #6c5ce7, #a29bfe);
    color: #fff;
    font-size: 0.75rem;
    font-weight: 800;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .step-body {
    flex: 1;
    .step-title {
      font-size: 0.88rem;
      font-weight: 600;
      color: rgba(255, 255, 255, 0.85);
      margin-bottom: 3px;
    }
    .step-desc {
      font-size: 0.78rem;
      color: rgba(255, 255, 255, 0.4);
      line-height: 1.5;
    }
    .step-time {
      font-size: 0.7rem;
      color: #a29bfe;
      margin-top: 4px;
    }
  }
`;

/* ── Tags / Badges ────────────────────────── */
export const TagList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
`;

export const Tag = styled.span`
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 0.7rem;
  font-weight: 600;
  background: rgba(108, 92, 231, 0.12);
  color: #a29bfe;
  border: 1px solid rgba(108, 92, 231, 0.2);
`;

export const PhaseBadge = styled.div`
  padding: 5px 12px;
  border-radius: 8px;
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  background: ${(p) => p.$bg || "rgba(108,92,231,0.15)"};
  color: ${(p) => p.$color || "#a29bfe"};
  border: 1px solid ${(p) => p.$color || "#a29bfe"}33;
`;

/* ── Feynman ──────────────────────────────── */
export const FeynmanBox = styled.div`
  padding: 20px;
  animation: ${fadeIn} 0.4s ease;

  textarea {
    width: 100%;
    min-height: 140px;
    padding: 14px 16px;
    border-radius: 14px;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.08);
    color: #fff;
    font-size: 0.9rem;
    line-height: 1.7;
    resize: vertical;
    outline: none;
    font-family: inherit;
    transition: border-color 0.2s;
    &:focus {
      border-color: rgba(108, 92, 231, 0.5);
    }
    &::placeholder {
      color: rgba(255, 255, 255, 0.2);
    }
  }
`;

export const FeynmanSubmitBtn = styled.button`
  margin-top: 12px;
  width: 100%;
  padding: 14px;
  border-radius: 12px;
  background: linear-gradient(135deg, #00b894, #00cec9);
  border: none;
  color: #fff;
  font-weight: 700;
  font-size: 0.9rem;
  cursor: pointer;
  transition: opacity 0.2s;
  &:hover {
    opacity: 0.85;
  }
  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
`;

export const ScoreCircle = styled.div`
  width: 80px;
  height: 80px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.6rem;
  font-weight: 800;
  margin: 0 auto 16px;
  background: conic-gradient(
    ${(p) =>
        p.$score >= 80 ? "#00b894" : p.$score >= 50 ? "#fdcb6e" : "#ff7675"}
      ${(p) => p.$score * 3.6}deg,
    rgba(255, 255, 255, 0.06) 0deg
  );
  color: #fff;
  position: relative;

  &::after {
    content: "";
    position: absolute;
    inset: 6px;
    border-radius: 50%;
    background: rgba(6, 6, 16, 0.95);
  }

  span {
    position: relative;
    z-index: 1;
  }
`;

/* ── Misc ─────────────────────────────────── */
export const LoadingDots = styled.div`
  display: flex;
  gap: 6px;
  padding: 14px 18px;
  align-self: flex-start;

  span {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #a29bfe;
    animation: ${pulse} 1.2s ease-in-out infinite;
    &:nth-child(2) {
      animation-delay: 0.2s;
    }
    &:nth-child(3) {
      animation-delay: 0.4s;
    }
  }
`;

export const ActionButton = styled.button`
  padding: 8px 14px;
  border-radius: 8px;
  font-size: 0.75rem;
  font-weight: 600;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.04);
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s;

  &:hover {
    background: rgba(108, 92, 231, 0.12);
    border-color: rgba(108, 92, 231, 0.3);
    color: #a29bfe;
  }
`;

export const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 12px;
  color: rgba(255, 255, 255, 0.2);
  font-size: 0.85rem;
  text-align: center;
  padding: 32px;

  svg {
    opacity: 0.3;
    animation: ${float} 3s ease-in-out infinite;
  }
`;

/* ── Resource Modal ───────────────────────── */
export const ResourceModalWrapper = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(8px);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
  animation: ${fadeIn} 0.2s ease-out;

  .modal-content {
    background: #0f0f13;
    width: 100%;
    max-width: 1200px;
    height: 90vh;
    border-radius: 20px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.6);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: 1px solid rgba(255, 255, 255, 0.1);
  }

  .modal-header {
    padding: 16px 24px;
    background: rgba(255, 255, 255, 0.03);
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    display: flex;
    justify-content: space-between;
    align-items: center;

    h3 {
      font-size: 1rem;
      font-weight: 600;
      color: #fff;
      display: flex;
      align-items: center;
      gap: 10px;
    }

    button {
      background: transparent;
      border: none;
      color: rgba(255, 255, 255, 0.5);
      cursor: pointer;
      padding: 8px;
      border-radius: 8px;
      transition: all 0.2s;
      &:hover {
        background: rgba(255, 255, 255, 0.1);
        color: #fff;
      }
    }
  }

  .err-msg {
    padding: 40px;
    text-align: center;
    color: rgba(255, 255, 255, 0.5);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    height: 100%;
    justify-content: center;
    background: radial-gradient(
      circle at center,
      rgba(162, 155, 254, 0.05) 0%,
      transparent 70%
    );

    h4 {
      color: #fff;
      font-size: 1.2rem;
    }
    p {
      max-width: 400px;
      line-height: 1.6;
    }
  }

  iframe {
    width: 100%;
    height: 100%;
    border: none;
    background: #fff;
  }
`;
