"use client";

import React from "react";
import {
  PageWrapper,
  LeftPanel,
  CenterPanel,
  RightPanel,
  SearchBox,
} from "@/app/oneconcept/_components/ConceptStyles";
import SourcePanel from "@/app/oneconcept/_components/SourcePanel";
import ChatPanel from "@/app/oneconcept/_components/ChatPanel";
import StructurePanel from "@/app/oneconcept/_components/StructurePanel";
import useConceptStore from "@/app/oneconcept/_components/ConceptStore";
import { Content, PageLayout } from "@/components/common/PageLayout";
import { PageTitle } from "@/components/common/PageTitle";
import Search from "@/components/common/Search";

export default function ConceptPage() {
  const phase = useConceptStore((s) => s.phase);
  const setPhase = useConceptStore((s) => s.setPhase);
  const setConceptInput = useConceptStore((s) => s.setConceptInput);

  const handleSearch = (value) => {
    if (!value.trim()) return;
    setConceptInput(value);
    setPhase("curating");
  };

  if (phase === "idle") {
    return (
      <PageLayout>
        <Content>
          <PageTitle>개념 이해를 도와드리겠습니다.</PageTitle>
          <Search onSearch={handleSearch} />
        </Content>
      </PageLayout>
    );
  }

  // On curating, show full-width center panel only
  if (phase === "curating") {
    return (
      <PageWrapper>
        <CenterPanel style={{ flex: 1 }}>
          <ChatPanel />
        </CenterPanel>
      </PageWrapper>
    );
  }

  // 3-panel view after curation (exploring, structure, etc)
  return (
    <PageWrapper>
      <LeftPanel>
        <SourcePanel />
      </LeftPanel>
      <CenterPanel>
        <ChatPanel />
      </CenterPanel>
      <RightPanel>
        <StructurePanel />
      </RightPanel>
    </PageWrapper>
  );
}
