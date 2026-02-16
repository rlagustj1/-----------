"use client";

import React from "react";
import styled from "styled-components";
import { useAppContent } from "./AppContext";
import { LogOut, FileText, BookOpen, Bot } from "lucide-react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";

const NavContainer = styled.nav`
  width: 100%;
  padding: 16px 40px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(0, 0, 0, 0.2);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  position: sticky;
  top: 0;
  z-index: 100;
`;

const LeftSection = styled.div`
  display: flex;
  align-items: center;
  gap: 32px;
`;

const NavLinks = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  background: rgba(255, 255, 255, 0.04);
  border-radius: 14px;
  padding: 4px;
  border: 1px solid rgba(255, 255, 255, 0.06);
`;

const NavLink = styled(Link)`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  border-radius: 10px;
  text-decoration: none;
  font-size: 0.9rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  color: ${(props) => (props.$active ? "#fff" : "rgba(255, 255, 255, 0.45)")};
  background: ${(props) =>
    props.$active ? "rgba(255, 255, 255, 0.08)" : "transparent"};
  box-shadow: ${(props) =>
    props.$active ? "0 2px 12px rgba(0, 0, 0, 0.15)" : "none"};

  svg {
    transition: all 0.25s;
    opacity: ${(props) => (props.$active ? 1 : 0.5)};
  }

  &:hover {
    color: #fff;
    background: rgba(255, 255, 255, 0.06);

    svg {
      opacity: 1;
    }
  }

  ${(props) =>
    props.$active &&
    `
    &::after {
      content: '';
      position: absolute;
      bottom: -1px;
      left: 50%;
      transform: translateX(-50%);
      width: 20px;
      height: 2px;
      background: linear-gradient(90deg, var(--primary-color), #9d50bb);
      border-radius: 2px;
    }
  `}
`;

const UserSection = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
`;

const UserInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 6px 12px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 50px;
  border: 1px solid rgba(255, 255, 255, 0.1);

  img {
    width: 28px;
    height: 28px;
    border-radius: 50%;
  }

  span {
    font-size: 0.9rem;
    font-weight: 500;
    color: var(--text-secondary);
  }
`;

const LogoutButton = styled.button`
  background: transparent;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.9rem;
  transition: all 0.2s;

  &:hover {
    color: #ff4d4d;
  }
`;

export default function Navigation() {
  const { user, logout } = useAppContent();
  const router = useRouter();
  const pathname = usePathname();

  if (!user) return null;

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const isReport =
    pathname === "/" ||
    pathname.startsWith("/writing") ||
    pathname.startsWith("/research") ||
    pathname.startsWith("/feedback") ||
    pathname.startsWith("/history") ||
    pathname.startsWith("/persona");
  const isConcept = pathname.startsWith("/concept");
  const isAssist = pathname.startsWith("/assist");

  return (
    <NavContainer>
      <LeftSection>
        <NavLinks>
          <NavLink href="/" $active={isReport}>
            <FileText size={16} />
            OneReport
          </NavLink>
          <NavLink href="/concept" $active={isConcept}>
            <BookOpen size={16} />
            OneConcept
          </NavLink>
          <NavLink href="/assist" $active={isAssist}>
            <Bot size={16} />
            OneAssist
          </NavLink>
        </NavLinks>
      </LeftSection>

      <UserSection>
        <UserInfo>
          <img src={user.image} alt={user.name} />
          <span>{user.name} 님</span>
        </UserInfo>

        <LogoutButton onClick={handleLogout}>
          <LogOut size={18} />
          Logout
        </LogoutButton>
      </UserSection>
    </NavContainer>
  );
}
