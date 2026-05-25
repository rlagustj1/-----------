"use client";

import React, { useState, useEffect } from "react";
import styled from "styled-components";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import { PageTitle } from "@/components/common/PageTitle";
import { Content, PageLayout } from "@/components/common/PageLayout";

export default function LoginPage() {
  const router = useRouter();
  const { status } = useSession();

  useEffect(() => {
    if (status === "authenticated") {
      router.push("/");
    }
  }, [status, router]);

  return (
    <PageLayout>
      <Content>
        <PageTitle>로그인 방법을 선택해 계속하세요</PageTitle>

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

        {process.env.NODE_ENV === "development" && (
          <TestButton
            variant="outlined"
            onClick={() => signIn("credentials", { email: "test2@example.com", name: "Test User 2", callbackUrl: "/" })}
            style={{ marginTop: "16px" }}
          >
            <span>[테스트 전용] 구글 에러 우회 로그인</span>
          </TestButton>
        )}
      </Content>
    </PageLayout>
  );
}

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
}
`;

const TestButton = styled(GoogleButton)`
  background: rgb(var(--mdui-color-primary-container));
  color: rgb(var(--mdui-color-on-primary-container));

  &::before {
    background-color: rgb(var(--mdui-color-on-primary-container));
  }
`;
