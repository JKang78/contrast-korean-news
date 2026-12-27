import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { IdeologyBadge } from "@/components/IdeologyBadge";
import { ArticleFeedback } from "@/components/ArticleFeedback";
import { ArrowLeft, ExternalLink, Clock, TrendingUp, FileText } from "lucide-react";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { SOURCES } from "@/lib/constants";
import { isPlaceholderThumbnail } from "@/lib/imageFallback";
import { Article, Ideology } from "@/types/news";
import { Progress } from "@/components/ui/progress";
import { formatBiasLabel, getBiasBadgeClass } from "@/lib/biasDisplay";

const ArticleDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: article, isLoading } = useQuery({
    queryKey: ["article", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("articles")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;
      
      return {
        id: data.id,
        sourceId: data.source_id,
        title: data.title,
        lead: data.lead,
        url: data.url,
        publishedAt: data.published_at,
        thumbnail: data.thumbnail,
        topic: data.topic,
        ideology: data.ideology as Ideology,
        score: data.score,
        keywords: data.keywords,
        bias: (data.bias ?? 'unknown'),
        a_side_summary: data.a_side_summary,
        b_side_summary: data.b_side_summary,
        aiAnalyzed: true,
        governmentStance: (data as any).government_stance,
        factOpinionRatio: (data as any).fact_opinion_ratio,
      } as Article;
    },
    enabled: !!id,
  });

  // Track article view
  useEffect(() => {
    if (id) {
      supabase.from('article_views').insert({
        article_id: id,
        user_id: null // Can add user tracking if needed
      });
    }
  }, [id]);

  const { data: relatedArticles } = useQuery({
    queryKey: ["related", article?.id, article?.issue_id, article?.keywords],
    queryFn: async () => {
      if (!article) return [];

      const mapRows = (rows: any[] = []) => rows.map((d: any) => ({
        id: d.id,
        sourceId: d.source_id,
        title: d.title,
        lead: d.lead,
        url: d.url,
        publishedAt: d.published_at,
        thumbnail: d.thumbnail,
        topic: d.topic,
        ideology: d.ideology as Ideology,
        score: d.score,
        bias: (d.bias ?? 'unknown'),
        a_side_summary: d.a_side_summary,
        b_side_summary: d.b_side_summary,
        keywords: d.keywords,
        issue_id: d.issue_id,
      })) as Article[];

      const baseSelect = () =>
        supabase
          .from("articles")
          .select("*")
          .neq("id", article.id)
          .order("published_at", { ascending: false })
          .limit(6);

      if (article.issue_id) {
        const { data, error } = await baseSelect().eq("issue_id", article.issue_id);
        if (!error && data?.length) {
          return mapRows(data);
        }
      }

      const keywordSlice = article.keywords?.slice(0, 2) ?? [];
      if (keywordSlice.length > 0) {
        const { data, error } = await baseSelect().contains("keywords", keywordSlice);
        if (!error && data?.length) {
          return mapRows(data);
        }
      }

      const { data } = await baseSelect().eq("topic", article.topic);
      return mapRows(data);
    },
    enabled: !!article,
  });

  const [detailImage, setDetailImage] = useState<string | null>(null);

  useEffect(() => {
    if (article?.thumbnail && !isPlaceholderThumbnail(article.thumbnail)) {
      setDetailImage(article.thumbnail);
    } else {
      setDetailImage(null);
    }
  }, [article?.thumbnail]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#1b120c] text-white/90">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-white/10 rounded w-3/4" />
            <div className="h-64 bg-white/10 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="min-h-screen bg-[#1b120c] text-white/90">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <p>기사를 찾을 수 없습니다.</p>
        </div>
      </div>
    );
  }

  const source = useMemo(() => SOURCES.find((s) => s.id === article.sourceId), [article.sourceId]);
  const publishedDate = useMemo(() => new Date(article.publishedAt), [article.publishedAt]);
  const biasNarrative = useMemo(() => {
    switch (article.bias) {
      case '좌파':
        return '이 매체는 진보 시각에서 정부와 보수 진영을 비판적으로 다루며 사회적 약자와 제도 개혁에 초점을 맞춥니다.';
      case '중도좌파':
        return '중도좌파 성향의 매체로, 기본적으로 진보 의제를 지지하지만 실리적 관점도 함께 다룹니다.';
      case '중도':
        return '중립적인 논조를 유지하며 좌우 시각을 균형 있게 다루려는 노선을 추구합니다.';
      case '중도우파':
        return '중도우파 언론은 시장과 안보 이슈에 민감하게 반응하며 정부 정책에 대해 실용적 검증을 강조합니다.';
      case '우파':
        return '보수 성향 매체로, 안보·경제 규제 완화와 같은 보수 의제를 강하게 옹호하는 경향이 있습니다.';
      default:
        return '';
    }
  }, [article.bias]);

  return (
    <div className="min-h-screen bg-[#1b120c] text-white/90">
      <Header />
      
      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="mb-6 gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          돌아가기
        </Button>

        <article className="space-y-6">
          {/* Header Section */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <IdeologyBadge ideology={article.ideology} score={article.score} />
              <Badge variant="secondary">{article.topic}</Badge>
              <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] uppercase tracking-[0.3em] ${getBiasBadgeClass(article.bias)}`}>
                {formatBiasLabel(article.bias)}
              </span>
              {article.aiAnalyzed && (
                <Badge variant="outline" className="gap-1">
                  <TrendingUp className="h-3 w-3" />
                  AI 분석 완료
                </Badge>
              )}
            </div>

            <h1 className="text-3xl md:text-4xl font-bold leading-tight">
              {article.title}
            </h1>

            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <time dateTime={article.publishedAt}>
                  {format(publishedDate, "yyyy년 M월 d일 HH:mm", { locale: ko })}
                </time>
              </div>
              <div className="flex items-center gap-1">
                <FileText className="h-4 w-4" />
                {source?.name}
              </div>
            </div>
          </div>

          {/* Thumbnail */}
          <div className="relative w-full aspect-video rounded-lg overflow-hidden">
            {detailImage ? (
              <img
                src={detailImage}
                alt={article.title}
                className="object-cover w-full h-full"
                onError={() => setDetailImage(null)}
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-primary/15 to-secondary/25" />
            )}
          </div>

          {/* Lead/Summary */}
          <Card className="border border-white/20 bg-[#120b07] text-white/85">
            <CardHeader>
              <CardTitle className="text-lg text-white">요약</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="leading-relaxed text-white/80">{article.lead}</p>
            </CardContent>
          </Card>
          
          {(article.a_side_summary || article.b_side_summary) && (
            <Card className="border border-white/20 bg-[#120b07] text-white/85">
              <CardHeader>
                <CardTitle className="text-lg text-white">시각별 요약</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-white/20 bg-[#1b120c] p-4 space-y-2">
                  <p className="text-xs font-semibold tracking-[0.3em] text-white/60">
                    A-Side ({formatBiasLabel(article.bias ?? "중도")})
                  </p>
                  <p className="text-sm leading-relaxed text-white/85 whitespace-pre-line">
                    {article.a_side_summary ?? "요약을 준비 중입니다."}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/20 bg-[#1b120c] p-4 space-y-2">
                  <p className="text-xs font-semibold tracking-[0.3em] text-white/60">
                    B-Side (대조 시각)
                  </p>
                  <p className="text-sm leading-relaxed text-white/85 whitespace-pre-line">
                    {article.b_side_summary ?? "요약을 준비 중입니다."}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* AI Analysis Results */}
          {article.aiAnalyzed && (
            <Card className="border border-white/20 bg-[#120b07] text-white/85">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <TrendingUp className="h-5 w-5" />
                  AI 분석 결과
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Ideology Spectrum */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">정치 성향</span>
                    <span className="text-sm text-muted-foreground">
                      {article.score > 5 ? "보수" : article.score < 5 ? "진보" : "중도"} ({article.score}/9)
                    </span>
                  </div>
                  <div className="relative h-4 bg-secondary/60 rounded-full overflow-hidden flex">
                    <div 
                      className="bg-gradient-to-r from-ideology-left to-ideology-left/80 h-full transition-all"
                      style={{ width: `${Math.max(0, 50 - ((article.score - 5) * 10))}%` }}
                    />
                    <div 
                      className="bg-gradient-to-l from-ideology-right to-ideology-right/80 h-full transition-all"
                      style={{ width: `${Math.max(0, 50 + ((article.score - 5) * 10))}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>진보 (1)</span>
                    <span>중도 (5)</span>
                    <span>보수 (9)</span>
                  </div>
                </div>

                {biasNarrative && (
                  <div className="space-y-2">
                    <span className="text-sm font-medium">매체 프레이밍 해설</span>
                    <p className="text-sm leading-relaxed text-white/70">{biasNarrative}</p>
                  </div>
                )}

                {article.keywords?.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">AI가 포착한 키워드</span>
                      <span className="text-xs text-white/60">상위 {Math.min(4, article.keywords.length)}개</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {article.keywords.slice(0, 4).map((keyword, idx) => (
                        <span key={idx} className="rounded-full border border-white/20 px-2 py-0.5 text-xs text-white/80">
                          {keyword}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Government Stance */}
                {article.governmentStance && (
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">정부 정책 입장</span>
                      <Badge variant={
                        article.governmentStance === 'supportive' ? 'default' :
                        article.governmentStance === 'critical' ? 'destructive' : 'secondary'
                      }>
                        {article.governmentStance === 'supportive' ? '찬성적' :
                         article.governmentStance === 'critical' ? '비판적' : '중립적'}
                      </Badge>
                    </div>
                  </div>
                )}

                {/* Fact-Opinion Ratio */}
                {article.factOpinionRatio !== undefined && (
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">팩트-오피니언 비율</span>
                      <span className="text-sm text-muted-foreground">
                        팩트 {article.factOpinionRatio}% / 오피니언 {100 - article.factOpinionRatio}%
                      </span>
                    </div>
                    <Progress value={article.factOpinionRatio} className="h-2" />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>오피니언 중심</span>
                      <span>팩트 중심</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Keywords */}
          <Card className="border border-white/20 bg-[#120b07] text-white/85">
            <CardHeader>
              <CardTitle className="text-lg text-white">핵심 키워드</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {article.keywords.map((keyword, index) => (
                  <Badge key={index} variant="outline" className="text-sm text-white border-white/40">
                    {keyword}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex flex-wrap gap-4">
            <Button asChild className="gap-2">
              <a href={article.url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4" />
                원문 보기
              </a>
            </Button>
            <ArticleFeedback
              articleId={article.id}
              currentIdeology={article.ideology}
              currentScore={article.score}
            />
          </div>

          {/* Related Articles */}
          {relatedArticles && relatedArticles.length > 0 && (
            <Card className="border border-white/20 bg-[#120b07] text-white/85">
              <CardHeader>
                <CardTitle className="text-white">관련 기사</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {relatedArticles.map((related) => {
                    const relatedSource = SOURCES.find((s) => s.id === related.sourceId);
                    return (
                      <div
                        key={related.id}
                        onClick={() => navigate(`/article/${related.id}`)}
                        className="p-4 rounded-lg border border-white/15 bg-[#1b120c] hover:border-primary/60 cursor-pointer transition-colors space-y-2"
                      >
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <h4 className="font-medium line-clamp-2 flex-1 text-white">{related.title}</h4>
                          <IdeologyBadge ideology={related.ideology} score={related.score} />
                        </div>
                        <div className="flex items-center gap-2 text-xs text-white/60">
                          <span>{relatedSource?.name}</span>
                          <span>•</span>
                          <span>{related.topic}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </article>
      </main>
    </div>
  );
};

export default ArticleDetail;
