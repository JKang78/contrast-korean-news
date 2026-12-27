import { Header } from "@/components/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SOURCES } from "@/lib/constants";
import { IdeologyBadge } from "@/components/IdeologyBadge";
import { AlertCircle, Scale, Shield, ExternalLink } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const About = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 py-8 max-w-4xl space-y-8">
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <Scale className="h-8 w-8 text-primary" />
            <h1 className="text-4xl font-bold">TheMelt 소개</h1>
          </div>
          
          <p className="text-lg text-muted-foreground leading-relaxed">
            TheMelt는 동일한 이슈에 대한 다양한 정치적 관점의 기사를 나란히 비교해 볼 수 있는 
            뉴스 메타포털입니다. 우리는 독자들이 균형 잡힌 시각으로 뉴스를 접하고, 
            스스로 판단할 수 있도록 돕는 것을 목표로 합니다.
          </p>
        </section>

        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>중요 공지</AlertTitle>
          <AlertDescription>
            이 플랫폼의 성향 분류와 점수는 독자의 편의를 위한 참고 자료일 뿐, 
            특정 언론사나 기사를 평가하거나 판단하는 것이 아닙니다. 
            모든 뉴스는 원문 링크를 통해 직접 확인하실 것을 권장합니다.
          </AlertDescription>
        </Alert>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              핵심 원칙
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">1. 저작권 준수</h3>
              <p className="text-sm text-muted-foreground">
                기사 전문을 게재하지 않으며, 제목과 짧은 요약, 출처만을 표시합니다. 
                모든 기사는 원본 링크를 제공하여 독자가 직접 원문을 확인할 수 있도록 합니다.
              </p>
            </div>
            
            <div>
              <h3 className="font-semibold mb-2">2. 투명성</h3>
              <p className="text-sm text-muted-foreground">
                성향 분류와 점수 산정 방식을 공개하며, RSS 피드 등 공식적으로 제공되는 
                뉴스 소스만을 활용합니다.
              </p>
            </div>
            
            <div>
              <h3 className="font-semibold mb-2">3. 다양한 관점</h3>
              <p className="text-sm text-muted-foreground">
                한 가지 관점만 제시하지 않고, 진보-중도진보-중도-중도보수-보수의 다양한 시각을 제공하여 
                독자가 스스로 판단할 수 있도록 합니다.
              </p>
            </div>

            <div>
              <h3 className="font-semibold mb-2">4. 무광고</h3>
              <p className="text-sm text-muted-foreground">
                광고 없이 운영되며, 독자의 자발적 기부로만 운영됩니다.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>성향 스코어 설명</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              성향 스코어는 1-9점 척도로 표현되며, 다음과 같이 구분됩니다:
            </p>
            
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <IdeologyBadge ideology="LEFT" score={1} />
                <span className="text-sm">1-2점: 진보 성향</span>
              </div>
              <div className="flex items-center gap-3">
                <IdeologyBadge ideology="CENTER_LEFT" score={3} />
                <span className="text-sm">3-4점: 중도진보 성향</span>
              </div>
              <div className="flex items-center gap-3">
                <IdeologyBadge ideology="CENTER" score={5} />
                <span className="text-sm">5점: 중도 성향</span>
              </div>
              <div className="flex items-center gap-3">
                <IdeologyBadge ideology="CENTER_RIGHT" score={6} />
                <span className="text-sm">6-7점: 중도보수 성향</span>
              </div>
              <div className="flex items-center gap-3">
                <IdeologyBadge ideology="RIGHT" score={8} />
                <span className="text-sm">8-9점: 보수 성향</span>
              </div>
            </div>

            <div className="mt-6 p-4 bg-muted/50 rounded-lg">
              <h3 className="text-lg font-semibold mb-3">성향 판별 방법론</h3>
              <div className="space-y-3 text-sm text-muted-foreground">
                <div>
                  <h4 className="font-medium text-foreground mb-1">1단계: 언론사 기본 성향</h4>
                  <p>각 언론사는 과거 보도 경향, 논조, 주요 이슈에 대한 입장을 분석하여 기본 성향 점수가 부여됩니다.</p>
                </div>
                <div>
                  <h4 className="font-medium text-foreground mb-1">2단계: AI 개별 기사 분석</h4>
                  <p>각 기사의 제목과 요약문을 AI가 분석하여 언론사 기본 점수를 ±2점 범위 내에서 조정합니다. 이를 통해 같은 언론사 내에서도 기사마다 다른 성향을 반영할 수 있습니다.</p>
                </div>
                <div>
                  <h4 className="font-medium text-foreground mb-1">3단계: 다차원 분석</h4>
                  <p>AI는 다음 요소들도 함께 분석합니다:</p>
                  <ul className="list-disc list-inside ml-2 mt-1 space-y-1">
                    <li><strong>정부 정책 입장:</strong> 찬성적/비판적/중립적</li>
                    <li><strong>팩트-오피니언 비율:</strong> 사실 중심 vs 의견 중심</li>
                    <li><strong>핵심 키워드:</strong> 기사의 주요 주제와 이슈</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium text-foreground mb-1">4단계: 사용자 피드백</h4>
                  <p>각 기사에 피드백을 남기실 수 있으며, 이는 향후 AI 모델 개선에 활용됩니다.</p>
                </div>
              </div>
            </div>

            <div className="mt-6 p-4 border border-border rounded-lg">
              <h3 className="text-lg font-semibold mb-2">투명성 원칙</h3>
              <p className="text-sm text-muted-foreground">
                TheMelt는 성향 판별의 투명성을 최우선으로 합니다. 모든 언론사의 기본 성향 점수는 공개되며, 
                AI 분석 결과에 동의하지 않으시면 언제든 피드백을 남기실 수 있습니다. 
                여러분의 피드백은 더 정확한 성향 분석을 위해 소중하게 활용됩니다.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>뉴스 소스 목록</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {SOURCES.map((source) => (
                <div
                  key={source.id}
                  className="flex items-center justify-between p-3 rounded-lg border"
                >
                  <div className="flex items-center gap-3">
                    <a
                      href={source.baseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold hover:text-primary transition-colors flex items-center gap-1"
                    >
                      {source.name}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <span className="text-xs text-muted-foreground">
                      ({source.country === "KR" ? "국내" : "해외"})
                    </span>
                  </div>
                  <IdeologyBadge
                    ideology={source.defaultIdeology}
                    score={source.defaultScore}
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>면책 사항</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>
              • 본 플랫폼은 뉴스 메타포털로서 원본 기사를 가공하거나 편집하지 않습니다.
            </p>
            <p>
              • 성향 분류와 점수는 참고용이며, 언론사나 기사의 우열을 평가하지 않습니다.
            </p>
            <p>
              • 기사의 정확성과 신뢰성에 대한 책임은 원 저작권자에게 있습니다.
            </p>
            <p>
              • 저작권 관련 문의사항은 각 언론사에 직접 연락하시기 바랍니다.
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default About;
