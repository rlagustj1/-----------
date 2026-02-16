"use client";

import React from "react";
import {
  PageWrapper,
  LeftPanel,
  CenterPanel,
  RightPanel,
} from "@/components/concept/ConceptStyles";
import SourcePanel from "@/components/concept/SourcePanel";
import ChatPanel from "@/components/concept/ChatPanel";
import StructurePanel from "@/components/concept/StructurePanel";
import useConceptStore from "@/components/concept/ConceptStore";

export default function ConceptPage() {
  const phase = useConceptStore((s) => s.phase);
  const isIdle = phase === "idle" || phase === "curating";

  // On idle / curating, show full-width center panel only
  if (isIdle) {
    return (
      <PageWrapper>
        <CenterPanel style={{ flex: 1 }}>
          <ChatPanel />
        </CenterPanel>
      </PageWrapper>
    );
  }

  // 3-panel view after curation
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
