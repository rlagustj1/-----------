import styled from "styled-components";
import { GlassCard } from "./SharedStyles";

export const DashboardContainer = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: 40px 20px;
  min-height: 100vh;
`;

export const DashboardHeader = styled.header`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 40px;
`;

export const Brand = styled.div`
  font-size: 2rem;
  font-weight: 700;
  background: linear-gradient(to right, #ffffff, #00d2ff);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  cursor: pointer;
`;

export const ActionGrid = styled.section`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 20px;
  margin-bottom: 40px;
`;

export const ActionCard = styled(GlassCard)`
  padding: 30px;
  display: flex;
  flex-direction: column;
  gap: 15px;
  cursor: pointer;

  .icon {
    font-size: 2rem;
    margin-bottom: 10px;
  }

  h3 {
    margin: 0;
  }

  p {
    margin: 0;
    color: var(--text-secondary);
  }
`;

export const SectionTitle = styled.h2`
  font-size: 1.25rem;
  font-weight: 600;
  margin-bottom: 20px;
  color: var(--text-primary);
  display: flex;
  align-items: center;
  gap: 10px;
`;

export const HistoryGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px;
`;

export const HistoryCard = styled(GlassCard)<{ dashed?: boolean }>`
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  cursor: pointer;
  ${(props) =>
    props.dashed &&
    "border-style: dashed; justify-content: center; align-items: center;"}

  h4 {
    margin: 0;
  }

  .date {
    font-size: 0.85rem;
    color: var(--text-secondary);
  }
`;

export const PersonaConfig = styled(GlassCard).attrs({ as: "section" })`
  margin-top: 40px;
  padding: 30px;
`;

export const ConfigInput = styled.textarea`
  width: 100%;
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid var(--surface-border);
  border-radius: 12px;
  padding: 15px;
  color: white;
  font-family: inherit;
  resize: vertical;
  min-height: 100px;
  margin-top: 15px;

  &:focus {
    outline: none;
    border-color: var(--primary-color);
  }
`;
