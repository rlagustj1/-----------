"use client";

import React from "react";
import styled, { css } from "styled-components";
import { useAppContent } from "../provider/AppContext";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signIn, signOut } from "next-auth/react";
import Logo from "@/assets/Logo";

export default function Navigation() {
  const { user, appTheme, toggleTheme } = useAppContent();

  const pathname = usePathname();

  return (
    <NavContainer>
      <LeftSection>
        <Link
          href="/"
          style={{ display: "flex", color: "rgb(var(--mdui-color-primary))" }}
        >
          <Logo />
        </Link>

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
          suppressHydrationWarning
        />

        {user ? (
          <mdui-dropdown>
            <mdui-avatar
              src={user.image}
              slot="trigger"
              style={{ cursor: "pointer" }}
              tabIndex="0"
            />

            <mdui-menu>
              <UserInfo>
                <mdui-avatar src={user.image} />
                {user.name}
              </UserInfo>
              <mdui-divider />

              <mdui-menu-item
                icon="logout--outlined"
                onClick={() => signOut({ redirect: false })}
              >
                로그아웃
              </mdui-menu-item>
            </mdui-menu>
          </mdui-dropdown>
        ) : (
          <Link href="/login" style={{ display: "flex" }}>
            <mdui-button suppressHydrationWarning>로그인</mdui-button>
          </Link>
        )}
      </RightSection>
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

const UserInfo = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 8px;
  padding: 16px;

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
