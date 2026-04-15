import { Cards, FeatureCard } from "@/components/common/FeatureCard";
import { PageTitle } from "@/components/common/PageTitle";
import { Content, PageLayout } from "@/components/common/PageLayout";

const MainPage = () => {
  return (
    <PageLayout>
      <Content>
        <PageTitle>무엇을 도와드릴까요?</PageTitle>

        <Cards>
          <FeatureCard
            icon="article--outlined"
            title="OneReport"
            description={
              <>
                주제 선정부터 작성, 첨삭까지
                <br />
                보고서 작성을 AI로 간편하게 진행합니다.
              </>
            }
            link="/onereport"
          />
          <FeatureCard
            icon="auto_stories--outlined"
            title="OneConcept"
            description={
              <>
                학습하고 싶은 개념을
                <br />
                소크라테스식 대화로 깊이 이해합니다.
              </>
            }
            link="/oneconcept"
          />
    
        </Cards>
      </Content>
    </PageLayout>
  );
};

export default MainPage;
