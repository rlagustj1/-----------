import styled from "styled-components";
import { GlassCard } from "./SharedStyles";

export const ResearchPage = styled.div`
  /* Standard page layout */
`;

export const SearchSection = styled.div`
  text-align: center;
  margin-bottom: 60px;

  h1 {
    margin-bottom: 20px;
    font-size: 2.5rem;
  }
`;

export const SearchContainer = styled.div`
  position: relative;
  max-width: 700px;
  margin: 0 auto;
`;

export const SearchInput = styled.input`
  width: 100%;
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid var(--surface-border);
  border-radius: 20px;
  padding: 15px 15px 15px 50px;
  color: white;
  font-family: inherit;
  font-size: 1.2rem;
  height: 60px;
  box-shadow: 0 0 20px rgba(0, 210, 255, 0.2);

  &:focus {
    outline: none;
    border-color: var(--primary-color);
  }
`;

export const ResultsLayout = styled.div`
  display: grid;
  grid-template-columns: 1fr 300px;
  gap: 30px;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

export const TopicRecommendation = styled(GlassCard)<{ active?: boolean }>`
  padding: 25px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border: ${(props) =>
    props.active
      ? "2px solid var(--primary-color)"
      : "1px solid var(--surface-border)"};

  .content {
    flex: 1;
  }

  .tags {
    display: flex;
    gap: 8px;
    margin-bottom: 10px;
  }

  .tag {
    font-size: 0.7rem;
    padding: 2px 8px;
    border-radius: 4px;
    background: rgba(0, 210, 255, 0.1);
    color: var(--primary-color);
  }

  h3 {
    margin-bottom: 8px;
  }

  p {
    color: var(--text-secondary);
    font-size: 0.9rem;
  }

  .actions {
    display: flex;
    gap: 10px;
    margin-left: 20px;
  }
`;

export const KeepWidget = styled(GlassCard).attrs({ as: "aside" })`
  padding: 20px;
  height: fit-content;
  position: sticky;
  top: 20px;

  .empty {
    font-size: 0.85rem;
    color: var(--text-secondary);
    text-align: center;
    margin-top: 40px;
    padding: 20px;
    border: 1px dashed var(--surface-border);
    border-radius: 12px;
  }

  .items {
    margin-top: 20px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
`;

export const KeepItem = styled(GlassCard)`
  padding: 12px;
  font-size: 0.85rem;
  border-left: 3px solid var(--primary-color);
  border-radius: 8px;

  strong {
    display: block;
    margin-bottom: 4px;
  }
`;

export const DraftTriggerModal = styled(GlassCard)`
  margin-top: 60px;
  padding: 40px;
  background: linear-gradient(
    135deg,
    rgba(0, 210, 255, 0.1),
    rgba(157, 80, 187, 0.1)
  );
  text-align: center;

  h2 {
    margin-bottom: 15px;
  }

  p {
    color: var(--text-secondary);
    margin-bottom: 25px;
  }
`;
