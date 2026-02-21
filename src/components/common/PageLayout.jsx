import styled from "styled-components";

export const PageLayout = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: calc(100vh - 56px);
`;

export const Content = styled.main`
  width: 100%;
  max-width: ${({ $maxWidth }) => $maxWidth || "1128px"};
  display: flex;
  flex-direction: column;
  gap: ${({ $gap }) => $gap || 32}px;
  align-items: center;
`;
