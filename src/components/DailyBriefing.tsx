import { Article } from "@/types/news";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, FileText, TrendingUp, Star } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { formatBiasLabel, getBiasBadgeClass } from "@/lib/biasDisplay";

interface DailyBriefingProps {
  articles: Article[];
  trendingKeywords: string[];
  savedKeywords?: string[];
  className?: string;
}

interface BriefingStory {
  keyword: string;
  articles: Article[];
  readTime: number;
  isSaved?: boolean;
}

export const DailyBriefing = ({ articles, trendingKeywords, savedKeywords = [], className }: DailyBriefingProps) => {
  const [expandedStory, setExpandedStory] = useState<string | null>(null);

  // 사용자가 저장한 키워드를 우선적으로 표시, 그 다음 트렌딩 키워드
  const prioritizedKeywords = [
    ...savedKeywords,
    ...trendingKeywords.filter(k => !savedKeywords.includes(k))
  ];

  const stories: BriefingStory[] = prioritizedKeywords.slice(0, 7).map(keyword => {
    const keywordArticles = articles.filter(article => 
      article.keywords.some(k => k.toLowerCase().includes(keyword.toLowerCase())) ||
      article.title.toLowerCase().includes(keyword.toLowerCase())
    );
    
    const isSavedKeyword = savedKeywords.includes(keyword);
    
    return {
      keyword,
      articles: keywordArticles.slice(0, 3),
      readTime: Math.ceil(keywordArticles.length * 0.5), // 기사당 약 30초 예상
      isSaved: isSavedKeyword
    };
  }).filter(story => story.articles.length > 0); // 기사가 있는 키워드만 표시

  const totalArticles = stories.reduce((sum, story) => sum + story.articles.length, 0);
  const totalReadTime = stories.reduce((sum, story) => sum + story.readTime, 0);

  return (
    <Card className={cn("bg-card/95 backdrop-blur-xl border-border/50 shadow-2xl overflow-hidden", className)}>
      <CardHeader className="space-y-4 pb-4 bg-gradient-to-b from-primary/5 to-transparent">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          <CardTitle className="text-2xl font-display font-bold text-foreground">
            Daily Briefing
          </CardTitle>
        </div>
        
        <div className="space-y-2 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            <span className="font-semibold">{stories.length} stories</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            <span>{totalArticles} articles · {totalReadTime}분 읽기</span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 pt-6 max-h-[calc(100vh-300px)] overflow-y-auto">
        {stories.map((story) => (
          <div key={story.keyword} className="space-y-2">
            {/* 키워드 헤더 */}
            {story.isSaved && (
              <div className="flex items-center gap-2 mb-2 px-2">
                <Star className="h-3.5 w-3.5 fill-primary text-primary" />
                <span className="text-xs font-semibold text-primary">
                  {story.keyword}
                </span>
              </div>
            )}
            {/* 대표 기사들 */}
            {story.articles.slice(0, 2).map((article, idx) => (
              <a
                key={article.id}
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block group"
              >
                <div className="flex gap-3 p-3 rounded-lg hover:bg-secondary/50 transition-all duration-300 border border-transparent hover:border-border/50">
                  {article.thumbnail && (
                    <div className="w-16 h-16 rounded-md overflow-hidden bg-secondary/30 shrink-0">
                      <img
                        src={article.thumbnail}
                        alt={article.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-sm line-clamp-2 text-foreground group-hover:text-primary transition-colors leading-tight mb-1">
                      {article.title}
                    </h4>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary" className="text-[10px] px-2 py-0">
                        {article.topic}
                      </Badge>
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-[0.3em] ${getBiasBadgeClass(article.bias)}`}>
                        {formatBiasLabel(article.bias)}
                      </span>
                    </div>
                  </div>
                </div>
              </a>
            ))}

            {/* 추가 기사 링크 */}
            {story.articles.length > 2 && (
              <button
                onClick={() => setExpandedStory(expandedStory === story.keyword ? null : story.keyword)}
                className="w-full text-left px-3 py-2 text-xs text-muted-foreground hover:text-primary transition-colors flex items-center gap-1"
              >
                <span className="text-primary">+</span>
                <span className="underline decoration-dotted underline-offset-2">
                  {story.articles.length - 2}개 더보기
                </span>
              </button>
            )}

            {/* 확장된 기사 목록 */}
            {expandedStory === story.keyword && story.articles.slice(2).map((article) => (
              <a
                key={article.id}
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block ml-3 text-xs text-muted-foreground hover:text-primary transition-colors line-clamp-1"
              >
                • {article.title}
              </a>
            ))}
          </div>
        ))}

        {/* 원문 출처 비율 */}
        <div className="mt-6 p-3 rounded-lg bg-secondary/30 border border-border/40">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <div className="w-8 h-8 rounded bg-primary/20 flex items-center justify-center shrink-0">
              <span className="text-primary font-bold text-sm">
                {Math.round((articles.filter(a => a.url).length / articles.length) * 100)}%
              </span>
            </div>
            <span className="leading-tight">
              출처 링크 제공
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
