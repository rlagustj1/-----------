"use client";

import React, { useState, useEffect } from "react";
import styled from "styled-components";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import { PageTitle } from "@/components/common/PageTitle";
import { Content, PageLayout } from "@/components/common/PageLayout";

const LoginContainer = styled.div`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;

  padding: 20px;
`;

const LoginCard = styled("mdui-card")`
  width: 100%;
  max-width: 440px;
  padding: 32px;
  text-align: center;

  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;

const LogoSection = styled.div`
  margin-bottom: 40px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;

  .icon-wrapper {
    width: 64px;
    height: 64px;
    background: linear-gradient(135deg, var(--primary-color), #9d50bb);
    border-radius: 18px;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 8px 16px rgba(0, 210, 255, 0.2);
  }

  h1 {
    font-size: 2rem;
    font-weight: 700;
    background: linear-gradient(to right, #fff, rgba(255, 255, 255, 0.6));
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    letter-spacing: -0.02em;
  }

  p {
    color: var(--text-secondary);
    font-size: 1rem;
    line-height: 1.5;
  }
`;

const GoogleButton = styled.button`
  width: 100%;
  max-width: 720px;
  height: 48px;
  padding: 0 32px 0 24px;
  border-radius: 24px;
  border: none;
  background: rgb(var(--mdui-color-secondary-container));
  color: rgb(var(--mdui-color-on-secondary-container));
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
  user-select: none;

  &::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgb(var(--mdui-color-on-secondary-container));
    opacity: 0;
    transition: opacity 0.2s;
  }

  &:hover::before {
    opacity: 0.08;
  }

  &:focus::before {
    opacity: 0.12;
  }

  &:active::before {
    opacity: 0.12;
  }

  svg {
    width: 18px;
    height: 18px;
    position: relative;
    z-index: 1;
  }

  span {
    position: relative;
    z-index: 1;
  }
`;

const ToggleText = styled.p`
  margin-top: 24px;
  font-size: 0.9rem;
  color: var(--text-secondary);

  button {
    background: transparent;
    border: none;
    color: var(--primary-color);
    font-weight: 600;
    cursor: pointer;
    margin-left: 4px;
    padding: 0;
    &:hover {
      text-decoration: underline;
    }
  }
`;

export default function LoginPage() {
  const router = useRouter();
  const { data: session, status } = useSession();

  // useEffect(() => {
  //   if (status === "authenticated") {
  //     router.push("/");
  //   }
  // }, [status, router]);
  //  XXX

  return (
    <PageLayout>
      <Content>
        <PageTitle>환영합니다!</PageTitle>

        <GoogleButton
          variant="outlined"
          onClick={() => signIn("google", { callbackUrl: "/" })}
        >
          <svg viewBox="0 0 24 24">
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              fill="#EA4335"
            />
          </svg>
          <span>Google로 계속하기</span>
        </GoogleButton>

        {/* <ToggleText>
          {isSignUp ? "이미 계정이 있으신가요?" : "아직 계정이 없으신가요?"}
          <button type="button" onClick={() => setIsSignUp(!isSignUp)}>
            {isSignUp ? "로그인하기" : "회원가입하기"}
          </button>
        </ToggleText> */}
      </Content>
    </PageLayout>
  );
}
