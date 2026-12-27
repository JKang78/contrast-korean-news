import { useMemo, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Article } from "@/types/news";
import { Flame, TrendingUp, ArrowUpRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface TopIssuesProps {
  articles: Article[];
  trendingKeywords: string[];
}

interface Issue {
  keyword: string;
  totalArticles: number;
  sampleArticle?: Article;
  trend: "up" | "stable" | "down";
}

const ideologyLabel: Record<Article["ideology"], string> = {
  LEFT: "진보",
  CENTER_LEFT: "중도진보",
  CENTER: "중도",
  CENTER_RIGHT: "중도보수",
  RIGHT: "보수",
};

export const TopIssues = ({ articles, trendingKeywords }: TopIssuesProps) => {
  const [userSearches, setUserSearches] = useState<{ keyword: string; count: number }[]>([]);
  const [viewTrending, setViewTrending] = useState<{ keyword: string; count: number }[]>([]);
  const [naverTrending, setNaverTrending] = useState<{ keyword: string; rank: number }[]>([]);

  useEffect(() => {
    fetchUserTrending();
    fetchNaverTrending();
  }, []);

  const fetchUserTrending = async () => {
    const oneDayAgo = new Date();
    oneDayAgo.setDate(oneDayAgo.getDate() - 1);

    // 사용자 검색 통계
    const { data: searches } = await supabase
      .from('user_search_history')
      .select('keyword')
      .gte('created_at', oneDayAgo.toISOString());

    const searchCount: Record<string, number> = {};
    searches?.forEach(s => {
      searchCount[s.keyword] = (searchCount[s.keyword] || 0) + 1;
    });

    const topSearches = Object.entries(searchCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([keyword, count]) => ({ keyword, count }));

    setUserSearches(topSearches);

    // 조회수 기반 트렌딩
    const { data: views } = await supabase
      .from('article_views')
      .select('article_id')
      .gte('created_at', oneDayAgo.toISOString());

    const viewCount: Record<string, number> = {};
    views?.forEach(v => {
      viewCount[v.article_id] = (viewCount[v.article_id] || 0) + 1;
    });

    const topArticleIds = Object.entries(viewCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([id]) => id);

    if (topArticleIds.length > 0) {
      const { data: topArticles } = await supabase
        .from('articles')
        .select('keywords')
        .in('id', topArticleIds);

      const keywordCount: Record<string, number> = {};
      topArticles?.forEach(article => {
        article.keywords?.forEach((keyword: string) => {
          keywordCount[keyword] = (keywordCount[keyword] || 0) + 1;
        });
      });

      const topKeywords = Object.entries(keywordCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([keyword, count]) => ({ keyword, count }));

      setViewTrending(topKeywords);
    }
  };

  const fetchNaverTrending = async () => {
    const { data } = await supabase
      .from('trending_keywords_external')
      .select('keyword, rank')
      .eq('source', 'naver')
      .order('rank', { ascending: true })
      .limit(10);

    if (data) {
      setNaverTrending(data);
    }
  };

  const unifiedIssues = useMemo<Issue[]>(() => {
    const keywordScores: Record<string, { score: number; sources: string[] }> = {};

    // 네이버 트렌딩 (가중치: 10점, 순위에 따라 감소)
    naverTrending.forEach(({ keyword, rank }) => {
      const score = 10 - (rank * 0.5);
      if (!keywordScores[keyword]) {
        keywordScores[keyword] = { score: 0, sources: [] };
      }
      keywordScores[keyword].score += score;
      keywordScores[keyword].sources.push('네이버');
    });

    // 기사 키워드 (가중치: 5점)
    trendingKeywords.slice(0, 10).forEach((keyword, index) => {
      const score = 5 - (index * 0.3);
      if (!keywordScores[keyword]) {
        keywordScores[keyword] = { score: 0, sources: [] };
      }
      keywordScores[keyword].score += score;
      keywordScores[keyword].sources.push('기사');
    });

    // 사용자 검색 (가중치: 검색 횟수 * 0.5)
    userSearches.forEach(({ keyword, count }) => {
      if (!keywordScores[keyword]) {
        keywordScores[keyword] = { score: 0, sources: [] };
      }
      keywordScores[keyword].score += count * 0.5;
      keywordScores[keyword].sources.push('검색');
    });

    // 조회수 기반 (가중치: 조회 횟수 * 0.3)
    viewTrending.forEach(({ keyword, count }) => {
      if (!keywordScores[keyword]) {
        keywordScores[keyword] = { score: 0, sources: [] };
      }
      keywordScores[keyword].score += count * 0.3;
      keywordScores[keyword].sources.push('조회');
    });

    // 점수 기준으로 정렬하고 상위 10개 선택
    const topKeywords = Object.entries(keywordScores)
      .sort((a, b) => b[1].score - a[1].score)
      .slice(0, 10)
      .map(([keyword]) => keyword);

    // 각 키워드에 대한 Issue 객체 생성
    return topKeywords.map(keyword => {
      const keywordArticles = articles.filter(article =>
        article.keywords.some(k => k.toLowerCase().includes(keyword.toLowerCase())) ||
        article.title.toLowerCase().includes(keyword.toLowerCase())
      );

      return {
        keyword,
        totalArticles: keywordArticles.length,
        sampleArticle: keywordArticles[0],
        trend: "up" as const,
      };
    }).filter(issue => issue.totalArticles > 0);
  }, [articles, trendingKeywords, userSearches, viewTrending, naverTrending]);


  if (unifiedIssues.length === 0) {
    return null;
  }

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-destructive" />
            <CardTitle className="text-xl font-display font-bold text-foreground">
              Top 이슈
            </CardTitle>
          </div>
        </div>
        <CardDescription className="text-sm">
          지금 가장 뜨거운 뉴스 키워드
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-2">
        <div className="space-y-3">
          {unifiedIssues.map((issue, index) => (
            <Link
              key={issue.keyword}
              to={`/keyword/${encodeURIComponent(issue.keyword)}`}
              className="block group"
            >
              <div className="p-3 rounded-lg border border-border hover:border-primary/50 hover:bg-accent/50 transition-all duration-200">
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2.5 flex-1 min-w-0">
                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary font-bold text-xs shrink-0">
                      {index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors line-clamp-1">
                        {issue.keyword}
                      </h4>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                  </div>
                </div>

                <div className="flex items-center gap-1.5 mb-2.5">
                  <Badge variant="secondary" className="text-[10px] font-semibold px-2 py-0.5">
                    {issue.totalArticles}개
                  </Badge>
                  {issue.trend === "up" && (
                    <Badge variant="destructive" className="text-[10px] font-semibold gap-1 px-2 py-0.5">
                      <TrendingUp className="h-2.5 w-2.5" />
                      HOT
                    </Badge>
                  )}
                </div>

                {issue.sampleArticle && (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
                      <span className="px-2 py-0.5 rounded-full border border-border text-[10px]">
                        {ideologyLabel[issue.sampleArticle.ideology]}
                      </span>
                      <span className="truncate">{issue.sampleArticle.sourceId}</span>
                    </div>
                    <p className="text-sm text-muted-foreground leading-snug line-clamp-2">
                      {issue.sampleArticle.title}
                    </p>
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>

        <Link to="/dashboard" className="block">
          <div className="text-center py-3 text-xs text-muted-foreground hover:text-primary transition-colors border-t border-border/50 mt-4">
            전체 통계 보기 →
          </div>
        </Link>
      </CardContent>
    </Card>
  );
};
