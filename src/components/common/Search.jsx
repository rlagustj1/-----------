"use client";

import React, { useState, useRef, useEffect } from "react";
import styled, { css, keyframes } from "styled-components";

/**
 * Material Design 3 Search Component
 * 구현 사양: https://m3.material.io/components/search/specs
 * 가이드라인: https://m3.material.io/components/search/guidelines
 *
 * 특징:
 * - M3 Search Bar의 Pill 형태 (56px 높이, 28px 반경)
 * - 포커스 시 Suggestions View 확장 및 그림자 효과
 * - Leading icon (Search) -> Back arrow 전환 애니메이션 (선택적)
 * - Trailing icons (Clear, Voice, Profile)
 */

export default function Search({
  placeholder = "검색어를 입력하세요",
  onSearch,
}) {
  const [isFocused, setIsFocused] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const inputRef = useRef(null);

  const handleClear = (e) => {
    e.stopPropagation();
    setSearchValue("");
    inputRef.current?.focus();
  };

  const handleBack = (e) => {
    e.stopPropagation();
    setIsFocused(false);
    inputRef.current?.blur();
  };

  const handleSubmit = (e) => {
    if (e.key === "Enter") {
      onSearch?.(searchValue);
      inputRef.current?.blur();
      setIsFocused(false);
    }
  };

  const handleSuggestionClick = (text) => {
    setSearchValue(text);
    onSearch?.(text);
    setIsFocused(false);
  };

  return (
    <SearchWrapper>
      <SearchContainer $isFocused={isFocused}>
        <LeadingAction>
          {isFocused ? (
            <mdui-button-icon
              icon="arrow_back--outlined"
              onClick={handleBack}
              title="뒤로 가기"
            ></mdui-button-icon>
          ) : (
            <IconContainer>
              <mdui-icon name="search--outlined"></mdui-icon>
            </IconContainer>
          )}
        </LeadingAction>

        <StyledInput
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onKeyDown={handleSubmit}
          onBlur={() => {
            // 클릭 이벤트를 위해 약간의 지연 시간을 둠
            setTimeout(() => setIsFocused(false), 200);
          }}
        />

        <TrailingActions>
          {searchValue && (
            <mdui-button-icon
              icon="close--outlined"
              onClick={handleClear}
              title="지우기"
            ></mdui-button-icon>
          )}
        </TrailingActions>
      </SearchContainer>

      {/* {isFocused && (
        <SuggestionsView>
          <SuggestionHeader>최근</SuggestionHeader>

          <SuggestionItem
            onClick={() => handleSuggestionClick("인공지능 리포트 작성")}
          >
            <mdui-icon name="history"></mdui-icon>
            <SuggestionText>인공지능 리포트 작성</SuggestionText>
          </SuggestionItem>
          <SuggestionItem
            onClick={() => handleSuggestionClick("학교 과제 가이드")}
          >
            <mdui-icon name="history"></mdui-icon>
            <SuggestionText>학교 과제 가이드</SuggestionText>
          </SuggestionItem>
        </SuggestionsView>
      )} */}
    </SearchWrapper>
  );
}

const fadeIn = keyframes`
  from { opacity: 0; transform: translateY(-8px); }
  to { opacity: 1; transform: translateY(0); }
`;

const SearchWrapper = styled.div`
  position: relative;
  width: 100%;
  max-width: 720px;
  margin: 0 auto;
  font-family: inherit;
`;

const SearchContainer = styled.div`
  display: flex;
  align-items: center;
  height: 56px;
  background: rgb(var(--mdui-color-surface-container-high));
  /* border-radius: ${({ $isFocused }) =>
    $isFocused ? "28px 28px 0 0" : "28px"}; */
  border-radius: 28px;
  padding: 0 4px 0 16px;
  transition: all 0.3s cubic-bezier(0.2, 0, 0, 1);
  box-shadow: ${({ $isFocused }) =>
    $isFocused ? "var(--mdui-shadow-2)" : "var(--mdui-shadow-0)"};
  z-index: 101;
  position: relative;

  &:hover {
    background: rgb(var(--mdui-color-surface-container-highest));
    ${({ $isFocused }) => !$isFocused && "box-shadow: var(--mdui-shadow-1);"}
  }

  ${({ $isFocused }) =>
    $isFocused &&
    css`
      background: rgb(var(--mdui-color-surface-container-highest));
    `}
`;

const LeadingAction = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 48px;
  margin-left: -8px;
`;

const IconContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  color: rgb(var(--mdui-color-on-surface-variant));

  mdui-icon {
    font-size: 24px;
  }
`;

const StyledInput = styled.input`
  flex: 1;
  border: none;
  background: transparent;
  outline: none;
  height: 100%;
  padding: 0 8px;
  font-size: 16px;
  font-weight: 400;
  color: rgb(var(--mdui-color-on-surface));
  font-family: inherit;

  &::placeholder {
    color: rgb(var(--mdui-color-on-surface-variant));
  }
`;

const TrailingActions = styled.div`
  display: flex;
  align-items: center;
  gap: 0px;
`;

const SuggestionsView = styled.div`
  position: absolute;
  top: 56px;
  left: 0;
  right: 0;
  background: rgb(var(--mdui-color-surface-container-highest));
  border-radius: 0 0 28px 28px;
  box-shadow: var(--mdui-shadow-2);
  padding: 8px 0 16px 0;
  z-index: 100;
  /* animation: ${fadeIn} 0.2s cubic-bezier(0.2, 0, 0, 1); */
  overflow: hidden;
`;

const SuggestionHeader = styled.div`
  padding: 12px 24px 8px;
  font-size: 12px;
  font-weight: 600;
  color: rgb(var(--mdui-color-primary));
  letter-spacing: 0.1px;
`;

const SuggestionItem = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 0 24px;
  height: 56px; /* M3 standard item height */
  cursor: pointer;
  color: rgb(var(--mdui-color-on-surface));
  transition: background 0.15s;

  &:hover {
    background: rgba(var(--mdui-color-on-surface), 0.08);
  }

  mdui-icon {
    font-size: 24px; /* M3 standard icon size */
    color: rgb(var(--mdui-color-on-surface-variant));
  }
`;

const SuggestionText = styled.span`
  font-size: 16px; /* Body Large */
  font-weight: 400;
`;

const Divider = styled.div`
  height: 1px;
  background: rgb(var(--mdui-color-outline-variant));
  margin: 8px 16px;
  opacity: 0.3;
`;
