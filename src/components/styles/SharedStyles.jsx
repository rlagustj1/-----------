"use client";

import styled from "styled-components";

export const ButtonPrimary = styled.button`
  background: linear-gradient(
    135deg,
    var(--primary-color),
    var(--secondary-color)
  );
  color: white;
  border: none;
  padding: 12px 24px;
  border-radius: 12px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 4px 15px rgba(0, 210, 255, 0.3);

  &:hover {
    opacity: 0.9;
    transform: scale(1.02);
    box-shadow: 0 6px 20px rgba(0, 210, 255, 0.4);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
  }
`;

export const ButtonOutline = styled.button`
  background: transparent;
  color: white;
  border: 1px solid var(--surface-border);
  padding: 12px 24px;
  border-radius: 12px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;

  &:hover {
    background: var(--surface-color);
    border-color: var(--primary-color);
  }
`;
