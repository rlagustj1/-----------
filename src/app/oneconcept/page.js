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
  return (
    <PageLayout>
      <Content>
        <PageTitle>개념 이해를 도와드리겠습니다.</PageTitle>

        {/* <SearchBox>
          <input type="text" placeholder="Search" />
        </SearchBox> */}

        <Search />
      </Content>
    </PageLayout>
  );

  // const phase = useConceptStore((s) => s.phase);
  // const isIdle = phase === "idle" || phase === "curating";

  // // On idle / curating, show full-width center panel only
  // if (isIdle) {
  //   return (
  //     <PageWrapper>
  //       <CenterPanel style={{ flex: 1 }}>
  //         <ChatPanel />
  //       </CenterPanel>
  //     </PageWrapper>
  //   );
  // }

  // // 3-panel view after curation
  // return (
  //   <PageWrapper>
  //     <LeftPanel>
  //       <SourcePanel />
  //     </LeftPanel>
  //     <CenterPanel>
  //       <ChatPanel />
  //     </CenterPanel>
  //     <RightPanel>
  //       <StructurePanel />
  //     </RightPanel>
  //   </PageWrapper>
  // );
}
