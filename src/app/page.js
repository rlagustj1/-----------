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
          <FeatureCard
            icon="smart_toy--outlined"
            title="OneAssist"
            description={
              <>
                과제 도우미, 공학용 계산, 논문 요약 등<br />
                모든 과제를 위한 올인원 어시스턴트입니다.
              </>
            }
            link="oneassist"
          />
        </Cards>
      </Content>
    </PageLayout>
  );
};

export default MainPage;
