"use client";

import styled from "styled-components";

export const Card = styled.div`
  border: 1px solid rgba(145, 145, 230, 0.2);
  background-color: rgba(0, 0, 0, 0.1);
  border-radius: 16px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
`;

export const ClickableCard = styled(Card)`
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);

  &:hover {
    opacity: 0.9;
    background-color: rgba(255, 255, 255, 0.05);
  }

  &:active {
    background-color: rgba(255, 255, 255, 0.1);
    transform-origin: center;
  }
`;
