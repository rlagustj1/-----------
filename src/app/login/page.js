"use client";

import React, { useState, useEffect } from "react";
import styled from "styled-components";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import { Sparkles, Loader2, Mail, Lock, User, ArrowRight, Github } from "lucide-react";

const GoogleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

const LoginContainer = styled.div`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at top right, rgba(0, 210, 255, 0.05), transparent),
              radial-gradient(circle at bottom left, rgba(157, 80, 187, 0.05), transparent);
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
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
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

const Divider = styled.div`
  display: flex;
  align-items: center;
  margin: 24px 0;
  color: var(--text-secondary);
  font-size: 0.9rem;
  
  &::before, &::after {
    content: "";
    flex: 1;
    height: 1px;
    background: rgba(255, 255, 255, 0.1);
  }
  
  span {
    padding: 0 10px;
    opacity: 0.6;
  }
`;

const SocialButtons = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const SocialButton = styled.button`
  width: 100%;
  padding: 14px;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.05);
  color: #fff;
  font-size: 0.95rem;
  font-weight: 500;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  transition: all 0.2s;

  &:hover {
    background: rgba(255, 255, 255, 0.1);
    border-color: rgba(255, 255, 255, 0.2);
    transform: translateY(-1px);
  }
  
  svg {
    opacity: 0.9;
  }
`;

const ToggleText = styled.p`
margin - top: 24px;
font - size: 0.9rem;
color: var(--text - secondary);

  button {
  background: transparent;
  border: none;
  color: var(--primary - color);
  font - weight: 600;
  cursor: pointer;
  margin - left: 4px;
  padding: 0;
    &:hover {
    text - decoration: underline;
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
            <p style={{ color: "#ff4d4d", fontSize: "0.85rem", marginTop: "4px" }}>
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

        <Divider>
          <span>또는</span>
        </Divider>

        <SocialButtons>
          <SocialButton onClick={() => signIn("google", { callbackUrl: "/" })} type="button">
            <GoogleIcon />
            Google로 계속하기
          </SocialButton>
          <SocialButton onClick={() => signIn("github", { callbackUrl: "/" })} type="button">
            <Github size={20} />
            Github로 계속하기
          </SocialButton>
        </SocialButtons>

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

