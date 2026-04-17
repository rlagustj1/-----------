"use client";

import Link from "next/link";
import styled, { css } from "styled-components";

export const FeatureCard = ({
  variant = "filled",
  color = "primary",
  link,
  icon,
  title,
  description,
}) => {
  const content = (
    <CardBox variant={variant} clickable={!!link} suppressHydrationWarning>
      <mdui-icon
        name={icon}
        style={{ fontSize: 40, color: `rgb(var(--mdui-color-${color}))` }}
      />
      <CardTitle>{title}</CardTitle>
      <CardDescription>{description}</CardDescription>
    </CardBox>
  );

  return link ? <Link href={link}>{content}</Link> : content;
};

export const Cards = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 24px;
  width: 100%;
`;

const CardBox = styled("mdui-card")`
  padding: 32px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 240px;

  ${({ variant }) =>
    variant === "filled" &&
    css`
      background-color: rgb(var(--mdui-color-surface-container));
    `}
`;

const CardTitle = styled.h3`
  font-size: 32px;
  font-weight: 200;
`;

const CardDescription = styled.p`
  font-size: 14px;
  font-weight: 200;
  color: rgb(var(--mdui-color-on-surface-variant));
`;
