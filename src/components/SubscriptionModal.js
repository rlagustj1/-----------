"use client";

import React from "react";
import styled, { keyframes, css } from "styled-components";
import { Check, X, CreditCard, Crown, Lock, Globe } from "lucide-react";
import { useAppContent } from "./AppContext";

const fadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

const slideUp = keyframes`
  from { transform: translateY(30px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
`;

const Overlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.75);
  backdrop-filter: blur(8px);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: ${fadeIn} 0.3s ease-out;
  padding: 20px;
`;

const ModalContent = styled.div`
  background: #14141c;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 24px;
  width: 100%;
  max-width: 900px;
  max-height: 90vh;
  overflow-y: auto;
  position: relative;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.7);
  animation: ${slideUp} 0.4s cubic-bezier(0.16, 1, 0.3, 1);
  display: flex;
  flex-direction: column;
`;

const Header = styled.div`
  padding: 40px 40px 20px;
  text-align: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);

  h2 {
    font-size: 2rem;
    font-weight: 700;
    margin: 0 0 10px;
    background: linear-gradient(135deg, #fff, #a0aec0);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  p {
    color: rgba(255, 255, 255, 0.6);
    font-size: 1rem;
    margin: 0;
  }
`;

const CloseButton = styled.button`
  position: absolute;
  top: 20px;
  right: 20px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.6);
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: rgba(255, 255, 255, 0.1);
    color: #fff;
    transform: rotate(90deg);
  }
`;

const PlansContainer = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 30px;
  padding: 40px;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    padding: 20px;
  }
`;

const PlanCard = styled.div`
  background: ${(props) => (props.$isPremium ? "linear-gradient(145deg, rgba(20, 20, 28, 0.9), rgba(30, 30, 40, 0.9))" : "rgba(255, 255, 255, 0.03)")};
  border: 1px solid ${(props) => (props.$isPremium ? "#00cec9" : "rgba(255, 255, 255, 0.1)")};
  border-radius: 20px;
  padding: 30px;
  display: flex;
  flex-direction: column;
  position: relative;
  transition: transform 0.2s;

  ${(props) =>
        props.$isPremium &&
        css`
      box-shadow: 0 0 30px rgba(0, 206, 201, 0.15);
      &::before {
        content: 'RECOMMENDED';
        position: absolute;
        top: -12px;
        left: 50%;
        transform: translateX(-50%);
        background: #00cec9;
        color: #000;
        font-size: 0.75rem;
        font-weight: 800;
        padding: 4px 12px;
        border-radius: 12px;
        letter-spacing: 0.05em;
      }
    `}

  &:hover {
    transform: translateY(-5px);
  }
`;

const PlanHeader = styled.div`
  margin-bottom: 24px;
  text-align: center;

  h3 {
    font-size: 1.5rem;
    font-weight: 700;
    margin: 0 0 8px;
    color: ${(props) => (props.$isPremium ? "#00cec9" : "#fff")};
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }

  .price {
    font-size: 2rem;
    font-weight: 800;
    color: #fff;
    
    span {
      font-size: 1rem;
      font-weight: 400;
      color: rgba(255, 255, 255, 0.5);
    }
  }
`;

const FeatureList = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0 0 30px;
  flex: 1;

  li {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin-bottom: 12px;
    font-size: 0.95rem;
    color: rgba(255, 255, 255, 0.8);
    line-height: 1.5;

    svg {
      flex-shrink: 0;
      margin-top: 3px;
    }

    &.disabled {
      color: rgba(255, 255, 255, 0.3);
      text-decoration: line-through;
    }
  }
`;

const ActionButton = styled.button`
  width: 100%;
  padding: 16px;
  border-radius: 12px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  border: none;
  transition: all 0.2s;
  
  ${(props) =>
        props.$primary
            ? css`
          background: #00cec9;
          color: #000;
          box-shadow: 0 4px 15px rgba(0, 206, 201, 0.3);

          &:hover {
            background: #00b5b0;
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(0, 206, 201, 0.4);
          }
        `
            : css`
          background: rgba(255, 255, 255, 0.1);
          color: #fff;
          border: 1px solid rgba(255, 255, 255, 0.1);

          &:hover {
            background: rgba(255, 255, 255, 0.15);
          }
        `}
    
    &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
        transform: none !important;
    }
`;

const Badge = styled.span`
    background: rgba(255,255,255,0.1);
    color: rgba(255,255,255,0.8);
    font-size: 0.7rem;
    padding: 2px 6px;
    border-radius: 4px;
    margin-left: 6px;
    vertical-align: middle;
`;

export default function SubscriptionModal({ onClose }) {
    const { plan, setPlan } = useAppContent();

    const handleUpgrade = () => {
        // Mock payment logic
        if (confirm("Originex Premium으로 업그레이드 하시겠습니까? (테스트 결제)")) {
            setPlan("premium");
            alert("성공적으로 업그레이드 되었습니다! 모든 프리미엄 기능을 이용하실 수 있습니다.");
            onClose();
        }
    };

    return (
        <Overlay onClick={onClose}>
            <ModalContent onClick={(e) => e.stopPropagation()}>
                <CloseButton onClick={onClose}><X size={20} /></CloseButton>

                <Header>
                    <h2>Choose Your Plan</h2>
                    <p>학습의 깊이를 더하는 프리미엄 기능을 경험해보세요.</p>
                </Header>

                <PlansContainer>
                    {/* Free Plan */}
                    <PlanCard>
                        <PlanHeader>
                            <h3>Free</h3>
                            <div className="price">₩0 <span>/ 월</span></div>
                        </PlanHeader>
                        <FeatureList>
                            <li>
                                <Check size={16} color="#00cec9" />
                                <span>기본 보고서 초안 생성 <Badge>짧음</Badge></span>
                            </li>
                            <li>
                                <Check size={16} color="#00cec9" />
                                <span>기본 AI 첨삭 (3~5줄 요약)</span>
                            </li>
                            <li>
                                <Check size={16} color="#00cec9" />
                                <span>개념 설명 및 대화 <Badge>일 5회</Badge></span>
                            </li>
                            <li>
                                <Check size={16} color="#00cec9" />
                                <span>기본 논문 요약 (구조화)</span>
                            </li>
                            <li className="disabled">
                                <Lock size={16} color="rgba(255,255,255,0.3)" />
                                <span>심화 논리 구조 분석</span>
                            </li>
                            <li className="disabled">
                                <Lock size={16} color="rgba(255,255,255,0.3)" />
                                <span>성장 분석 리포트 전체 보기</span>
                            </li>
                            <li className="disabled">
                                <Lock size={16} color="rgba(255,255,255,0.3)" />
                                <span>고급 계산 (Wolfram Alpha)</span>
                            </li>
                        </FeatureList>
                        <ActionButton
                            disabled={plan === 'free'}
                            onClick={onClose}
                        >
                            {plan === 'free' ? "현재 이용 중" : "무료로 전환"}
                        </ActionButton>
                    </PlanCard>

                    {/* Premium Plan */}
                    <PlanCard $isPremium>
                        <PlanHeader $isPremium>
                            <h3><Crown size={24} fill="#00cec9" /> Premium</h3>
                            <div className="price">₩9,900 <span>/ 월</span></div>
                        </PlanHeader>
                        <FeatureList>
                            <li>
                                <Check size={16} color="#00cec9" />
                                <strong>무제한 긴 글 생성 & 문장 단위 첨삭</strong>
                            </li>
                            <li>
                                <Check size={16} color="#00cec9" />
                                <strong>심화 논리 구조 분석 & 재작성 제안</strong>
                            </li>
                            <li>
                                <Check size={16} color="#00cec9" />
                                <strong>무제한 AI 대화 & 파인만 학습법</strong>
                            </li>
                            <li>
                                <Check size={16} color="#00cec9" />
                                <strong>전체 성장 분석 리포트 잠금 해제</strong>
                            </li>
                            <li>
                                <Check size={16} color="#00cec9" />
                                <strong>School Assist 고급 기능 (Wolfram/Desmos)</strong>
                            </li>
                            <li>
                                <Check size={16} color="#00cec9" />
                                <span>우선 응답 처리 (Fast Pass)</span>
                            </li>
                        </FeatureList>
                        <ActionButton
                            $primary
                            onClick={handleUpgrade}
                            disabled={plan === 'premium'}
                        >
                            {plan === 'premium' ? "현재 이용 중" : "Premium 업그레이드"}
                        </ActionButton>
                    </PlanCard>
                </PlansContainer>

                <div style={{ textAlign: 'center', padding: '0 40px 40px', color: 'rgba(255,255,255,0.4)', fontSize: '0.85rem' }}>
                    <Globe size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    안전한 결제를 위해 토스페이먼츠 보안 모듈을 사용합니다. 언제든지 해지 가능합니다.
                </div>
            </ModalContent>
        </Overlay>
    );
}
