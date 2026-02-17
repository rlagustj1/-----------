"use client";

import React from "react";
import styled, { css } from "styled-components";
import { useAppContent } from "../provider/AppContext";
import { LogOut, FileText, BookOpen, Bot } from "lucide-react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";

export default function Navigation() {
  const { user, logout, appTheme, toggleTheme } = useAppContent();
  const router = useRouter();
  const pathname = usePathname();

  if (!user) return null;

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <NavContainer>
      <LeftSection>
        <Link href="/">Logo</Link>

        <Links>
          <NavLink
            href="/onereport"
            $active={pathname.startsWith("/onereport")}
          >
            OneReport
          </NavLink>
          <NavLink
            href="/oneconcept"
            $active={pathname.startsWith("/oneconcept")}
          >
            OneConcept
          </NavLink>
          <NavLink
            href="/oneassist"
            $active={pathname.startsWith("/oneassist")}
          >
            OneAssist
          </NavLink>
        </Links>
      </LeftSection>

      <RightSection>
        <mdui-button-icon
          icon="mode_night--outlined"
          selectable
          selected={appTheme === "light"}
          selected-icon="light_mode--outlined"
          onClick={toggleTheme}
        />

        <Link href="/login" style={{ display: "flex" }}>
          <mdui-button>로그인</mdui-button>
        </Link>
      </RightSection>

      {/*       <UserSection>
        <UserInfo>
          <img src={user.image} alt={user.name} />
          <span>{user.name} 님</span>
        </UserInfo>

        <LogoutButton onClick={handleLogout}>
          <LogOut size={18} />
          Logout
        </LogoutButton>
      </UserSection> */}
    </NavContainer>
  );
}

const NavContainer = styled.nav`
  width: 100%;
  height: 56px;
  display: flex;
  align-items: center;
  padding: 0 32px;
  justify-content: space-between;
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgb(var(--mdui-color-surface-color));
`;

const LeftSection = styled.div`
  display: flex;
  align-items: center;
  gap: 64px;
`;

const Links = styled.div`
  display: flex;
  align-items: center;
  gap: 32px;
`;

const NavLink = styled(Link)`
  text-decoration: none;
  font-size: 15px;
  font-weight: 400;
  color: rgb(var(--mdui-color-secondary));

  ${({ $active }) =>
    $active &&
    css`
      color: rgb(var(--mdui-color-primary));
      font-weight: 600;
    `}
`;

const RightSection = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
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
