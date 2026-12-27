import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Article } from "@/types/news";
import { EyeOff, TrendingUp, ArrowUpRight } from "lucide-react";

interface BlindspotProps {
  articles: Article[];
  trendingKeywords: string[];
}

interface BlindspotIssue {
  keyword: string;
  missingSpectrum: 'left' | 'center' | 'right';
  availableArticles: number;
  leftCount: number;
  centerCount: number;
  rightCount: number;
}

export const Blindspot = ({ articles, trendingKeywords }: BlindspotProps) => {
  const blindspotIssues = useMemo<BlindspotIssue[]>(() => {
    const issues: BlindspotIssue[] = [];
    
    // 이슈별로 분석
    trendingKeywords.forEach(keyword => {
      const keywordArticles = articles.filter(article =>
        (article.issue_title === keyword) ||
        article.keywords.some(k => k.toLowerCase().includes(keyword.toLowerCase())) ||
        article.title.toLowerCase().includes(keyword.toLowerCase())
      );

      if (keywordArticles.length < 3) return; // 최소 3개 이상 기사가 있어야 분석

      const leftCount = keywordArticles.filter(a => 
        a.ideology === 'LEFT' || a.ideology === 'CENTER_LEFT'
      ).length;
      const centerCount = keywordArticles.filter(a => a.ideology === 'CENTER').length;
      const rightCount = keywordArticles.filter(a => 
        a.ideology === 'RIGHT' || a.ideology === 'CENTER_RIGHT'
      ).length;

      // Blindspot 기준: 한쪽 스펙트럼의 기사가 전체의 10% 미만
      const total = keywordArticles.length;
      const threshold = total * 0.1;

      if (leftCount < threshold && (centerCount > 0 || rightCount > 0)) {
        issues.push({
          keyword,
          missingSpectrum: 'left',
          availableArticles: total,
          leftCount,
          centerCount,
          rightCount
        });
      } else if (rightCount < threshold && (centerCount > 0 || leftCount > 0)) {
        issues.push({
          keyword,
          missingSpectrum: 'right',
          availableArticles: total,
          leftCount,
          centerCount,
          rightCount
        });
      } else if (centerCount < threshold && (leftCount > 0 || rightCount > 0)) {
        issues.push({
          keyword,
          missingSpectrum: 'center',
          availableArticles: total,
          leftCount,
          centerCount,
          rightCount
        });
      }
    });

    return issues.slice(0, 5); // 상위 5개만 표시
  }, [articles, trendingKeywords]);

  if (blindspotIssues.length === 0) {
    return null;
  }

  const getSpectrumLabel = (spectrum: string) => {
    switch (spectrum) {
      case 'left': return '진보';
      case 'center': return '중도';
      case 'right': return '보수';
      default: return spectrum;
    }
  };

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <EyeOff className="h-5 w-5 text-primary" />
            <CardTitle className="text-xl font-display font-bold text-foreground">
              Blindspot
            </CardTitle>
          </div>
        </div>
        <CardDescription className="text-sm">
          특정 성향에서 거의 보도되지 않은 이슈
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-2">
        <div className="space-y-3">
          {blindspotIssues.map((issue, index) => (
            <Link
              key={issue.keyword}
              to={`/keyword/${encodeURIComponent(issue.keyword)}`}
              className="block group"
            >
              <div className="p-3 rounded-lg border border-border hover:border-primary/50 hover:bg-accent/50 transition-all duration-200">
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2.5 flex-1 min-w-0">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors line-clamp-1">
                        {issue.keyword}
                      </h4>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                  </div>
                </div>

                <div className="flex items-center gap-1.5 mb-2.5">
                  <Badge variant="outline" className="text-[10px] font-semibold px-2 py-0.5 border-destructive/50 text-destructive">
                    <EyeOff className="h-2.5 w-2.5 mr-1" />
                    {getSpectrumLabel(issue.missingSpectrum)} 부재
                  </Badge>
                  <Badge variant="secondary" className="text-[10px] font-semibold px-2 py-0.5">
                    {issue.availableArticles}개 기사
                  </Badge>
                </div>

                <div className="space-y-1.5">
                  <div className="relative h-1.5 bg-muted rounded-full overflow-hidden flex">
                    {issue.leftCount > 0 && (
                      <div
                        className="bg-ideology-left h-full transition-all duration-500"
                        style={{ width: `${(issue.leftCount / issue.availableArticles) * 100}%` }}
                      />
                    )}
                    {issue.centerCount > 0 && (
                      <div
                        className="bg-ideology-center h-full transition-all duration-500"
                        style={{ width: `${(issue.centerCount / issue.availableArticles) * 100}%` }}
                      />
                    )}
                    {issue.rightCount > 0 && (
                      <div
                        className="bg-ideology-right h-full transition-all duration-500"
                        style={{ width: `${(issue.rightCount / issue.availableArticles) * 100}%` }}
                      />
                    )}
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-muted-foreground font-medium">
                    <div className="flex items-center gap-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-ideology-left" />
                      <span>좌 {issue.leftCount}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-ideology-center" />
                      <span>중 {issue.centerCount}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-ideology-right" />
                      <span>우 {issue.rightCount}</span>
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
