import styled from "styled-components";
import { GlassCard } from "./SharedStyles";

export const FeedbackPage = styled.div`
  /* Standard page layout */
`;

export const FeedbackLayout = styled.div`
  display: grid;
  grid-template-columns: 1fr 350px;
  gap: 30px;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

export const DocumentPreview = styled(GlassCard)`
  padding: 0;
  min-height: 600px;
  display: flex;
  flex-direction: column;

  .header {
    padding: 40px;
    border-bottom: 1px solid var(--surface-border);
  }

  .editor-area {
    flex: 1;
    position: relative;
    padding: 40px;
  }
`;

export const AnalyzingOverlay = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  background: rgba(0, 0, 0, 0.5);
  z-index: 10;
  border-radius: 20px;
  text-align: center;
`;

export const InvisibleEditor = styled.textarea<{ isHidden: boolean }>`
  width: 100%;
  height: 100%;
  background: transparent;
  border: none;
  color: white;
  font-size: 1.1rem;
  line-height: 2;
  font-family: inherit;
  resize: none;
  outline: none;
  position: ${(props) => (props.isHidden ? "absolute" : "relative")};
  z-index: ${(props) => (props.isHidden ? 1 : 2)};
  opacity: ${(props) => (props.isHidden ? 0 : 1)};
`;

export const HighlightedContent = styled.div`
  font-size: 1.1rem;
  line-height: 2;
  white-space: pre-wrap;
  position: relative;
  z-index: 2;
  cursor: text;
`;

export const FeedbackSidebar = styled(GlassCard).attrs({ as: "aside" })`
  padding: 25px;
  height: 100%;
  overflow-y: auto;

  .empty {
    text-align: center;
    margin-top: 100px;
    color: var(--text-secondary);
  }

  .items {
    display: flex;
    flex-direction: column;
    gap: 15px;
    margin-top: 20px;
  }
`;

export const FeedbackItem = styled(GlassCard)<{ type: string }>`
  padding: 15px;
  font-size: 0.85rem;
  border-left: 4px solid
    ${(props) =>
      props.type === "improve"
        ? "var(--primary-color)"
        : props.type === "logic"
          ? "var(--secondary-color)"
          : "#ff6464"};

  .type-header {
    display: flex;
    align-items: center;
    gap: 5px;
    margin-bottom: 8px;
    font-weight: 600;
  }

  .original-text {
    color: var(--text-secondary);
    margin-bottom: 8px;
  }

  .suggestion {
    color: white;
  }
`;
