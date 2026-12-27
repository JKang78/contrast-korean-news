import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Article, Topic } from "@/types/news";
import { Header } from "@/components/Header";
import { ArticleCard } from "@/components/ArticleCard";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useLiveArticleRefresh } from "@/hooks/useLiveArticleRefresh";

type SectionMode = "topic" | "keyword" | "issue";

type SectionConfig = {
  label: string;
  description: string;
  topic?: Topic;
  keyword?: string;
  mode?: SectionMode;
};

const SECTION_CONFIG: Record<string, SectionConfig> = {
  politics: {
    label: "정치",
    description: "국내외 정치권에서 벌어지는 주요 이슈를 한눈에 모았습니다.",
    topic: "정치",
  },
  economy: {
    label: "경제",
    description: "금융·산업·시장 동향을 추적하며 경제 판도를 살펴봅니다.",
    topic: "경제",
  },
  international: {
    label: "국제",
    description: "세계 곳곳에서 벌어지는 국제 정세와 글로벌 뉴스를 정리했습니다.",
    topic: "국제",
  },
  industry: {
    label: "산업",
    description: "기업, 고용, 기술 혁신 등 산업 전반의 변화를 조망합니다.",
    topic: "사회",
  },
  society: {
    label: "사회",
    description: "사회 구조와 정책, 시민 생활에 영향을 주는 주요 이슈를 모았습니다.",
    topic: "사회",
  },
  issue: {
    label: "이슈",
    description: "지금 가장 뜨거운 이슈를 진보·중도·보수 시각으로 재구성했습니다.",
    mode: "issue",
  },
};

const SectionPage = () => {
  const { slug } = useParams();
  const { toast } = useToast();
  const section = slug ? SECTION_CONFIG[slug] : undefined;

  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchArticles = useCallback(async () => {
    setLoading(true);
    const lookbackDays = 30;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - lookbackDays);

    const { data, error } = await supabase
      .from("articles")
      .select("*")
      .gte("published_at", cutoffDate.toISOString())
      .order("published_at", { ascending: false })
      .limit(300);

    if (error) {
      toast({
        title: "오류",
        description: "기사를 불러오는데 실패했습니다.",
        variant: "destructive",
      });
    } else if (data) {
      const formatted: Article[] = data.map((article) => ({
        id: article.id,
        sourceId: article.source_id,
        title: article.title,
        lead: article.lead,
        url: article.url,
        publishedAt: article.published_at,
        thumbnail: article.thumbnail,
        topic: article.topic as Topic,
        ideology: article.ideology as Article["ideology"],
        score: article.score as Article["score"],
        bias: (article.bias ?? 'unknown') as Article['bias'],
        a_side_summary: article.a_side_summary,
        b_side_summary: article.b_side_summary,
        keywords: article.keywords,
        issue_id: article.issue_id,
        issue_title: article.issue_title,
        issue_summary: article.issue_summary,
      }));
      setArticles(formatted);
    }
    setLoading(false);
  }, [toast]);

  useLiveArticleRefresh(fetchArticles, {
    autoStart: true,
    intervalMs: 10 * 60 * 1000,
  });

  useEffect(() => {
    if (!slug) return;
    if (!section) return;
    fetchArticles();
  }, [slug, section, fetchArticles]);

  const filteredArticles = useMemo(() => {
    if (!section) return [];
    if (section.mode === "issue") return articles;
    return articles.filter((article) => {
      const topicMatch = section.topic ? article.topic === section.topic : true;
      const keywordMatch = section.keyword
        ? article.keywords.some((keyword) =>
            keyword.toLowerCase().includes(section.keyword!.toLowerCase()),
          )
        : true;
      return topicMatch && keywordMatch;
    });
  }, [articles, section]);

  const issueEntries = useMemo(() => {
    if (!section || section.mode !== "issue") return [];
    const map = new Map<
      string,
      {
        articles: Article[];
        summary?: string;
      }
    >();

    filteredArticles.forEach((article) => {
      const key =
        article.issue_title?.trim() ||
        article.issue_summary?.split("\n")[0]?.trim() ||
        article.title;
      if (!key) return;

      const entry = map.get(key) ?? { articles: [], summary: article.issue_summary };
      entry.articles.push(article);
      if (!entry.summary && article.issue_summary) entry.summary = article.issue_summary;
      map.set(key, entry);
    });

    return Array.from(map.entries())
      .map(([title, value]) => ({
        title,
        summary: value.summary,
        articles: value.articles.sort(
          (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
        ),
      }))
      .sort((a, b) => b.articles.length - a.articles.length);
  }, [filteredArticles, section]);

  if (!section) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-[#1b120c] text-white/90">
      <Header />
      <main className="container mx-auto max-w-[1200px] px-4 py-12 text-foreground">
        <header className="mb-12 text-center">
          <p className="text-xs uppercase tracking-[0.5em] text-white/70">Section</p>
          <h1 className="mt-4 text-4xl font-display font-bold text-white">{section.label}</h1>
          <p className="mt-4 text-base text-white/70">{section.description}</p>
        </header>

        {loading ? (
          <div className="grid gap-6 md:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-64" />
            ))}
          </div>
        ) : section.mode === "issue" ? (
          issueEntries.length === 0 ? (
            <div className="rounded-3xl border border-border/60 bg-card/70 p-10 text-center">
              <p className="text-lg text-muted-foreground">표시할 이슈가 없습니다.</p>
              <p className="text-sm text-muted-foreground">
                잠시 후 다시 방문해 주세요. 새로운 기사를 계속 모으고 있습니다.
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              {issueEntries.map((issue) => (
                <div
                  key={issue.title}
                  className="rounded-[32px] border border-border/70 bg-card/80 p-6 shadow-lg shadow-black/20"
                >
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-2xl font-display font-bold text-foreground">
                        {issue.title}
                      </h2>
                      {issue.summary && (
                        <p className="mt-2 text-sm text-muted-foreground line-clamp-3">
                          {issue.summary}
                        </p>
                      )}
                    </div>
                    <div className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
                      {issue.articles.length}개 기사
                    </div>
                  </div>

                  <div className="grid gap-6 md:grid-cols-2">
                    {issue.articles.slice(0, 4).map((article) => (
                      <ArticleCard key={article.id} article={article} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : filteredArticles.length === 0 ? (
          <div className="rounded-3xl border border-border/60 bg-card/70 p-10 text-center">
            <p className="text-lg text-muted-foreground">표시할 기사가 없습니다.</p>
              <p className="text-sm text-muted-foreground">
                잠시 후 다시 방문해 주세요. 새로운 기사를 계속 모으고 있습니다.
              </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {filteredArticles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default SectionPage;
