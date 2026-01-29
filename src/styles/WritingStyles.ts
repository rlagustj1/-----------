import styled from "styled-components";
import { GlassCard } from "./SharedStyles";

export const WritingWorkspace = styled.div`
  display: flex;
  height: calc(100vh - 180px);
  margin: -20px;
`;

export const AiGuideSidebar = styled.aside<{ isOpen: boolean }>`
  width: ${(props) => (props.isOpen ? "350px" : "0")};
  overflow: hidden;
  transition: 0.3s;
  border-right: ${(props) =>
    props.isOpen ? "1px solid var(--surface-border)" : "none"};
  background: rgba(255, 255, 255, 0.02);
  backdrop-filter: blur(10px);
  display: flex;
  flex-direction: column;

  .inner {
    padding: 25px;
    width: 350px;
    flex: 1;
    overflow-y: auto;
  }

  .guide-content {
    display: flex;
    flex-direction: column;
    gap: 20px;
    margin-top: 20px;
  }
`;

export const GuideItem = styled(GlassCard)`
  padding: 15px;
  font-size: 0.9rem;

  strong {
    display: block;
    margin-bottom: 8px;
    color: var(--primary-color);
  }

  p {
    color: var(--text-secondary);
    font-size: 0.8rem;
    line-height: 1.4;
  }
`;

export const EditorArea = styled.main`
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 0 40px;
`;

export const EditorHeader = styled.header`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 0;

  .left {
    display: flex;
    align-items: center;
    gap: 15px;
    flex: 1;
  }

  input {
    font-size: 1.4rem;
    background: transparent;
    border: none;
    color: white;
    font-weight: bold;
    width: 100%;
    outline: none;
  }
`;

export const EditorContainer = styled(GlassCard)`
  flex: 1;
  margin-bottom: 40px;
  padding: 20px;
  overflow: hidden;
  display: flex;
  flex-direction: column;

  .ql-container {
    font-family: "Outfit", sans-serif;
    font-size: 1.1rem;
    border: none !important;
  }
  .ql-toolbar {
    border: none !important;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1) !important;
  }
  .ql-editor {
    color: white;
    min-height: 200px;
  }
  .ql-toolbar button {
    color: rgba(255, 255, 255, 0.7) !important;
  }
  .ql-toolbar button:hover {
    color: var(--primary-color) !important;
  }
  .ql-toolbar button.ql-active {
    color: var(--primary-color) !important;
  }
  .ql-picker {
    color: rgba(255, 255, 255, 0.7) !important;
  }
`;
