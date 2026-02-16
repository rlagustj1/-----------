"use client";

import React, { useState, useEffect } from "react";
import styled from "styled-components";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import { Sparkles, Loader2, Mail, Lock, User, ArrowRight } from "lucide-react";

const LoginContainer = styled.div`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background:
    radial-gradient(circle at top right, rgba(0, 210, 255, 0.05), transparent),
    radial-gradient(
      circle at bottom left,
      rgba(157, 80, 187, 0.05),
      transparent
    );
  padding: 20px;
`;

const LoginCard = styled.div`
  width: 100%;
  max-width: 440px;
  background: rgba(255, 255, 255, 0.03);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 32px;
  padding: 48px;
  text-align: center;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.4);
  animation: fadeIn 0.8s cubic-bezier(0.16, 1, 0.3, 1);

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
    letter-spacing: -0.02em;
  }

  p {
    color: var(--text-secondary);
    font-size: 1rem;
    line-height: 1.5;
  }
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 32px;
`;

const InputGroup = styled.div`
  position: relative;
  display: flex;
  align-items: center;

  svg {
    position: absolute;
    left: 16px;
    color: var(--text-secondary);
    opacity: 0.5;
  }

  input {
    width: 100%;
    padding: 14px 14px 14px 48px;
    border-radius: 14px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(255, 255, 255, 0.05);
    color: #fff;
    font-size: 1rem;
    outline: none;
    transition: all 0.2s;

    &:focus {
      border-color: var(--primary-color);
      background: rgba(255, 255, 255, 0.08);
      box-shadow: 0 0 0 4px rgba(0, 210, 255, 0.1);
    }

    &::placeholder {
      color: var(--text-secondary);
      opacity: 0.4;
    }
  }
`;

const SubmitButton = styled.button`
  width: 100%;
  padding: 16px;
  border-radius: 14px;
  border: none;
  background: linear-gradient(135deg, var(--primary-color), #9d50bb);
  color: #fff;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-top: 8px;
  transition: all 0.3s;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(0, 210, 255, 0.3);
  }

  &:active {
    transform: translateY(0);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    transform: none;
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
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "authenticated") {
      router.push("/");
    }
  }, [status, router]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError("");
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (isSignUp) {
        // Mocking Sign up: In a real app, you'd call an API to create user
        console.log("Signing up user:", formData);
        // After sign up, login automatically
      }

      const result = await signIn("credentials", {
        email: formData.email,
        password: formData.password,
        redirect: false,
      });

      if (result.error) {
        setError("이메일 또는 비밀번호가 올바르지 않습니다.");
      } else {
        router.push("/");
      }
    } catch (err) {
      setError("인증 과정에서 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <LoginContainer>
      <LoginCard>
        <LogoSection>
          <div className="icon-wrapper">
            <Sparkles color="white" size={32} />
          </div>
          <h1>{isSignUp ? "계정 생성" : "반갑습니다"}</h1>
          <p>
            {isSignUp
              ? "새로운 AI 집필 여정을 시작하세요."
              : "AI 보고서 개발환경에 오신 것을 환영합니다."}
          </p>
        </LogoSection>

        <Form onSubmit={handleAuth}>
          {isSignUp && (
            <InputGroup>
              <User size={18} />
              <input
                type="text"
                name="name"
                placeholder="이름"
                required
                value={formData.name}
                onChange={handleChange}
              />
            </InputGroup>
          )}
          <InputGroup>
            <Mail size={18} />
            <input
              type="email"
              name="email"
              placeholder="이메일"
              required
              value={formData.email}
              onChange={handleChange}
            />
          </InputGroup>
          <InputGroup>
            <Lock size={18} />
            <input
              type="password"
              name="password"
              placeholder="비밀번호"
              required
              value={formData.password}
              onChange={handleChange}
            />
          </InputGroup>

          {error && (
            <p
              style={{
                color: "#ff4d4d",
                fontSize: "0.85rem",
                marginTop: "4px",
              }}
            >
              {error}
            </p>
          )}

          <SubmitButton type="submit" disabled={loading}>
            {loading ? (
              <Loader2 className="animate-spin" size={20} />
            ) : (
              <>
                {isSignUp ? "회원가입 완료" : "로그인"}
                <ArrowRight size={18} />
              </>
            )}
          </SubmitButton>
        </Form>

        <ToggleText>
          {isSignUp ? "이미 계정이 있으신가요?" : "아직 계정이 없으신가요?"}
          <button type="button" onClick={() => setIsSignUp(!isSignUp)}>
            {isSignUp ? "로그인하기" : "회원가입하기"}
          </button>
        </ToggleText>
      </LoginCard>
    </LoginContainer>
  );
}
