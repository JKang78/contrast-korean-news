// Cache bust: 2025-12-23
import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { Header } from "@/components/Header";
import { TrendingChips } from "@/components/TrendingChips";
import { DailyBriefing } from "@/components/DailyBriefing";
import { BlindspotFeed } from "@/components/BlindspotFeed";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { getTrendingKeywords, groupArticlesByKeyword } from "@/lib/mockData";
import { Topic, Ideology, Article } from "@/types/news";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "react-router-dom";
import { GroundFilters, GroundPreset } from "@/components/GroundFilters";
import { SOURCES } from "@/lib/constants";
import { isPlaceholderThumbnail } from "@/lib/imageFallback";
import { getBiasBadgeClass, formatBiasLabel } from "@/lib/biasDisplay";
import { useLiveArticleRefresh } from "@/hooks/useLiveArticleRefresh";

const Index = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTopic, setSelectedTopic] = useState<Topic | undefined>();
  const [selectedIdeology, setSelectedIdeology] = useState<Ideology | undefined>();
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [savedKeywords, setSavedKeywords] = useState<string[]>([]);
  const [activePreset, setActivePreset] = useState<string>("balanced");
  const [featuredIssue, setFeaturedIssue] = useState<string | null>(null);
  const hydratedThumbnails = useRef<Set<string>>(new Set());
  const [imageFailures, setImageFailures] = useState<Record<string, boolean>>({});

  const fetchArticles = useCallback(async () => {
    setLoading(true);
    // 최근 30일 동안의 기사만 가져와 UI가 비어 보이지 않도록 한다.
    const lookbackDays = 30;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - lookbackDays);
    const { data, error } = await supabase
      .from('articles')
      .select('*')
      .gte('published_at', cutoffDate.toISOString())
      .order('published_at', { ascending: false })
      .limit(300);
    if (error) {
      console.error('Error fetching articles:', error);
      toast({ title: '오류', description: '기사를 불러오는데 실패했습니다.', variant: 'destructive' });
    } else if (data) {
      const transformedArticles: Article[] = data.map(article => ({
        id: article.id,
        sourceId: article.source_id,
        title: article.title,
        lead: article.lead,
        url: article.url,
        publishedAt: article.published_at,
        thumbnail: article.thumbnail,
        topic: article.topic as Topic,
        ideology: article.ideology as Ideology,
        score: article.score as Article['score'],
        bias: (article.bias ?? 'unknown') as Article['bias'],
        a_side_summary: article.a_side_summary,
        b_side_summary: article.b_side_summary,
        keywords: article.keywords,
        issue_id: article.issue_id,
        issue_title: article.issue_title,
        issue_summary: article.issue_summary,
      }));
      setArticles(transformedArticles);
    }
    setLoading(false);
  }, [toast]);

  useLiveArticleRefresh(fetchArticles, {
    autoStart: true,
    intervalMs: 10 * 60 * 1000,
  });

  useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  useEffect(() => {
    if (user) {
      fetchSavedKeywords();
    } else {
      setSavedKeywords([]);
    }
  }, [user]);

  const fetchSavedKeywords = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('user_keywords')
      .select('keyword')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching saved keywords:', error);
    } else if (data) {
      setSavedKeywords(data.map(d => d.keyword));
    }
  };

  // Fetch inline image from article URL
  const requestInlineImage = useCallback(
    async (article: Article) => {
      if (!article.url) return;
      try {
        const { data, error } = await supabase.functions.invoke<{ imageUrl: string | null }>(
          'fetch-article-image',
          { body: { url: article.url } }
        );
        if (!error && data?.imageUrl) {
          setArticles((prev) =>
            prev.map((a) => (a.id === article.id ? { ...a, thumbnail: data.imageUrl } : a)),
          );
          setImageFailures((prev) => {
            const next = { ...prev };
            delete next[article.id];
            return next;
          });
          await supabase
            .from('articles')
            .update({ thumbnail: data.imageUrl })
            .eq('id', article.id);
        }
      } catch (err) {
        console.error('thumbnail hydration failed', err);
      }
    },
    [setArticles],
  );

  const filteredArticles = useMemo(() => {
    return articles.filter((article) => {
      const matchesQuery = !searchQuery ||
        article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        article.lead.toLowerCase().includes(searchQuery.toLowerCase()) ||
        article.keywords.some(k => k.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesTopic = !selectedTopic || article.topic === selectedTopic;
      const matchesIdeology = !selectedIdeology || article.ideology === selectedIdeology;

      return matchesQuery && matchesTopic && matchesIdeology;
    });
  }, [articles, searchQuery, selectedTopic, selectedIdeology]);

  const trendingKeywords = useMemo(() => getTrendingKeywords(filteredArticles), [filteredArticles]);

  useEffect(() => {
    if (!featuredIssue && trendingKeywords.length > 0) setFeaturedIssue(trendingKeywords[0]);
  }, [featuredIssue, trendingKeywords]);

  useEffect(() => {
    if (loading || articles.length === 0) return;

    const queue = articles
      .filter(
        (article) =>
          isPlaceholderThumbnail(article.thumbnail) &&
          article.url &&
          !hydratedThumbnails.current.has(article.id),
      )
      .slice(0, 20);

    if (queue.length === 0) return;

    let cancelled = false;

    const hydrateThumbnails = async () => {
      for (const article of queue) {
        if (cancelled) break;
        hydratedThumbnails.current.add(article.id);
        await requestInlineImage(article);
      }
    };

    hydrateThumbnails();

    return () => {
      cancelled = true;
    };
  }, [articles, loading, requestInlineImage]);

  const ideologyLabel: Record<Ideology, string> = {
    LEFT: '진보', CENTER_LEFT: '중도진보', CENTER: '중도', CENTER_RIGHT: '중도보수', RIGHT: '보수'
  };

  const flattenArticles = (group?: { left: Article[]; center: Article[]; right: Article[] }) => group ? [...group.left, ...group.center, ...group.right] : [];

  const getSourceName = (article: Article) => SOURCES.find((s) => s.id === article.sourceId)?.name ?? article.sourceId;

  const getArticleImage = useCallback(
    (article?: Article | null) => {
      if (!article) return null;
      if (imageFailures[article.id]) return null;
      if (article.thumbnail && !isPlaceholderThumbnail(article.thumbnail)) {
        return article.thumbnail;
      }
      return null;
    },
    [imageFailures],
  );

  const handleImageError = useCallback(
    (article?: Article | null) => {
      if (!article) return;
      setImageFailures((prev) => ({ ...prev, [article.id]: true }));
      if (article.url) {
        requestInlineImage(article);
      }
    },
    [requestInlineImage],
  );

  const issueEntries = useMemo(() => {
    const map = new Map<
      string,
      {
        title: string;
        summary?: string;
        articles: Article[];
      }
    >();

    filteredArticles.forEach((article) => {
      const normalizedTitle = article.issue_title
        ?.split(/[-–—:]/)[0]
        ?.trim();
      const fallbackTitle =
        article.keywords[0] ||
        article.title.split(/[-–—:]/)[0].trim();
      const groupKey =
        article.issue_id ||
        normalizedTitle?.toLowerCase() ||
        fallbackTitle.toLowerCase();

      if (!groupKey) return;

      const displayTitle = article.issue_title || normalizedTitle || fallbackTitle || "이슈";

      const entry =
        map.get(groupKey) ?? {
          title: displayTitle,
          summary: article.issue_summary,
          articles: [],
        };

      if (!entry.summary && article.issue_summary) {
        entry.summary = article.issue_summary;
      }
      entry.articles.push(article);
      entry.title = entry.title || displayTitle;

      map.set(groupKey, entry);
    });

    return Array.from(map.values()).sort(
      (a, b) => b.articles.length - a.articles.length,
    );
  }, [filteredArticles]);

  const highlightedIssue =
    featuredIssue && trendingKeywords.includes(featuredIssue)
      ? featuredIssue
      : trendingKeywords[0] || null;

  const highlightedGroups = useMemo(() => {
    if (!highlightedIssue) return null;
    return groupArticlesByKeyword(filteredArticles, highlightedIssue);
  }, [filteredArticles, highlightedIssue]);

  const highlightedArticles = flattenArticles(highlightedGroups ?? undefined);
  const heroPrimaryArticle = highlightedArticles[0];
  const heroSupportingArticles = highlightedArticles.slice(1, 3);
  const heroPrimaryImage = getArticleImage(heroPrimaryArticle);

  const secondaryIssueCards = useMemo(() => {
    return issueEntries
      .filter((entry) => entry.title !== highlightedIssue)
      .slice(0, 3)
      .map((entry) => ({
        issue: entry.title,
        article: entry.articles[0],
        total: entry.articles.length,
      }));
  }, [issueEntries, highlightedIssue]);

  const topIssueEntry = issueEntries[0];
  const topIssueFeatured = topIssueEntry?.articles[0];
  const topIssueSupport = topIssueEntry?.articles.slice(1, 4) ?? [];
  const topIssueImage = getArticleImage(topIssueFeatured);

  const handleSearch = async (query: string, topic?: Topic, ideology?: Ideology) => {
    setSearchQuery(query);
    setSelectedTopic(topic);
    setSelectedIdeology(ideology);
    if (query.trim()) {
      await supabase.from('user_search_history').insert({ keyword: query.trim(), user_id: user?.id || null });
    }
  };

  const handleKeywordClick = async (keyword: string) => {
    setSearchQuery(keyword);
    if (keyword.trim()) {
      await supabase.from('user_search_history').insert({ keyword: keyword.trim(), user_id: user?.id || null });
    }
  };

  const handleFeaturedIssueSelect = async (issue: string) => {
    setFeaturedIssue(issue);
    if (issue.trim()) {
      await supabase.from('user_search_history').insert({ keyword: issue.trim(), user_id: user?.id || null });
    }
  };

  const handlePresetSelect = (preset: GroundPreset) => {
    setActivePreset(preset.id);
    handleSearch(preset.search ?? "", preset.topic, preset.ideology);
    if (preset.id === 'blindspot') {
      setTimeout(() => { document.getElementById('blindspot-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 250);
    }
  };

  const renderBiasBadge = (bias: Article['bias'], extraClass?: string) => (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-[0.3em] ${getBiasBadgeClass(bias)} ${extraClass ?? ''}`}>
      {formatBiasLabel(bias)}
    </span>
  );

  return (
    <div className="min-h-screen bg-[#1b120c] text-white/90">
      <Header />
      <main className="container mx-auto px-4 py-16 max-w-[1600px] text-white/90 space-y-16">
        {topIssueEntry && topIssueFeatured && (
          <section className="mb-12 border-y border-white/20 py-12">
            <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
              <div className="space-y-6">
                <div className="border-b border-white/20 pb-6">
                  <p className="text-[11px] uppercase tracking-[0.45em] text-white/70">
                    Top Trending Issue
                  </p>
                  <h2 className="mt-2 text-4xl font-display font-bold leading-tight text-white">
                    {topIssueEntry.title}
                  </h2>
                  <p className="mt-4 text-sm text-white/80 max-w-3xl leading-relaxed">
                    {topIssueEntry.summary ||
                      `${topIssueEntry.articles.length}개의 기사에서 다뤄진 최신 이슈입니다. 서로 다른 시각을 한눈에 확인해 보세요.`}
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Button
                      onClick={() => handleFeaturedIssueSelect(topIssueEntry.title)}
                      className="rounded-full px-5"
                    >
                      홈에서 비교 보기
                    </Button>
                    <Button asChild variant="outline" className="rounded-full border-dashed px-5">
                      <Link to="/section/issue">이슈 전체 보기</Link>
                    </Button>
                  </div>
                </div>

                <div className="space-y-5">
                  <div className="space-y-2">
                    <p className="text-xs uppercase tracking-[0.45em] text-white/60">
                      {getSourceName(topIssueFeatured)} ·{" "}
                      {new Date(topIssueFeatured.publishedAt).toLocaleDateString("ko-KR", {
                        month: "long",
                        day: "numeric",
                      })}
                    </p>
                    <h3 className="text-2xl font-display font-bold leading-snug text-white">
                      {topIssueFeatured.title}
                    </h3>
                    <p className="mt-3 text-base text-white/80 leading-relaxed">
                      {topIssueFeatured.lead}
                    </p>
                    <a
                      href={topIssueFeatured.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex text-xs font-semibold uppercase tracking-[0.4em] text-primary"
                    >
                      원문 읽기
                    </a>
                  </div>

                  {topIssueSupport.length > 0 && (
                    <div className="space-y-3 border-t border-white/15 pt-4">
                      {topIssueSupport.map((article, idx) => (
                        <a
                          key={article.id}
                          href={article.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block text-left hover:text-primary"
                        >
                          <p className="text-xs uppercase tracking-[0.4em] text-white/60 mb-1">
                            {idx === 0 ? "Analysis" : ideologyLabel[article.ideology]}
                          </p>
                          <h4 className="text-lg font-semibold leading-snug text-white">
                            {article.title}
                          </h4>
                          <p className="mt-1 text-sm text-white/75 line-clamp-2">
                            {article.lead}
                          </p>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-3xl overflow-hidden border border-white/20">
                {topIssueImage ? (
                  <img
                    src={topIssueImage}
                    alt={topIssueFeatured.title}
                    className="h-full w-full object-cover"
                    onError={() => handleImageError(topIssueFeatured)}
                  />
                ) : (
                  <div className="h-full min-h-[320px] bg-gradient-to-br from-primary/20 to-secondary/30" />
                )}
                <div className="p-4 text-xs text-white/60 flex flex-wrap items-center gap-2">
                  <span>
                    {getSourceName(topIssueFeatured)} ·{" "}
                    {new Date(topIssueFeatured.publishedAt).toLocaleDateString("ko-KR", {
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                  {renderBiasBadge(topIssueFeatured.bias)}
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="mb-12 border-t border-white/20 pt-12">
          <div className="grid gap-6 xl:grid-cols-[260px_1fr_320px]">
            <aside className="space-y-6" />

            <div className="space-y-6">
              <div className="rounded-[40px] border border-white/10 bg-white p-8 text-[#1b120c] shadow-2xl shadow-black/10">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.4em] text-neutral-500">오늘의 트렌딩 이슈</p>
                    <h1 className="mt-2 text-4xl md:text-5xl font-display font-bold leading-tight text-[#1b120c]">{highlightedIssue ?? '트렌딩 이슈 없음'}</h1>
                    <p className="text-sm text-neutral-600">총 {highlightedArticles.length}개 기사 비교</p>
                  </div>
                  <Button asChild variant="outline" className="rounded-full px-6 border-[#1b120c] text-[#1b120c]">
                    <Link to="/about">플랫폼 소개</Link>
                  </Button>
                </div>

                <div className="mt-4">
                  {trendingKeywords.length > 0 ? (
                    <TrendingChips keywords={trendingKeywords} onSelect={handleFeaturedIssueSelect} />
                  ) : (
                    <p className="text-sm text-neutral-500">트렌딩 키워드를 수집하는 중입니다...</p>
                  )}
                </div>

                {heroPrimaryArticle ? (
                  <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
                    <div className="rounded-3xl overflow-hidden border border-white/20">
                      <Link to={`/article/${heroPrimaryArticle.id}`} className="block">
                        {heroPrimaryImage ? (
                          <img
                            src={heroPrimaryImage}
                            alt={heroPrimaryArticle.title}
                            className="h-full w-full object-cover"
                            onError={() => handleImageError(heroPrimaryArticle)}
                          />
                        ) : (
                          <div className="h-full min-h-[280px] w-full bg-gradient-to-br from-primary/20 to-secondary/30" />
                        )}
                      </Link>
                    </div>
                    <div className="space-y-4">
                      <Badge variant="secondary" className="text-xs font-semibold bg-[#1b120c]/10 text-[#1b120c]">
                        {heroPrimaryArticle.topic}
                      </Badge>
                      <div className="text-xs uppercase tracking-[0.35em] text-neutral-500 flex flex-wrap items-center gap-2">
                        <span>{getSourceName(heroPrimaryArticle)} · {new Date(heroPrimaryArticle.publishedAt).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}</span>
                        {renderBiasBadge(heroPrimaryArticle.bias, 'text-[#1b120c] border-[#1b120c]/50 bg-[#1b120c]/5')}
                      </div>
                      <Link to={`/article/${heroPrimaryArticle.id}`}>
                        <h2 className="text-3xl font-display font-bold leading-tight text-[#1b120c] hover:text-primary transition-colors">{heroPrimaryArticle.title}</h2>
                      </Link>
                      <p className="text-base text-[#1b120c]/75 line-clamp-4">{heroPrimaryArticle.lead}</p>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-500"><span>{ideologyLabel[heroPrimaryArticle.ideology]}</span><span>•</span><span>{heroPrimaryArticle.keywords.slice(0, 3).join(', ')}</span></div>
                      <div className="flex flex-wrap gap-3">
                        <Button asChild className="rounded-full px-5 bg-[#1b120c] text-white hover:bg-[#321f12]"><a href={heroPrimaryArticle.url} target="_blank" rel="noopener noreferrer">원문 읽기</a></Button>
                        {highlightedGroups && (
                          <div className="rounded-full border border-neutral-300 px-4 py-2 text-xs uppercase tracking-[0.35em] text-neutral-500">{highlightedGroups.left.length + highlightedGroups.center.length + highlightedGroups.right.length}개 기사</div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-8 text-white/70">아직 이슈 데이터가 없습니다。 새로고침으로 RSS를 수집해보세요。</div>
                )}

                {heroSupportingArticles.length > 0 && (
                  <div className="mt-6 grid gap-4 md:grid-cols-2">
                    {heroSupportingArticles.map((article) => (
                      <Link
                        key={article.id}
                        to={`/article/${article.id}`}
                        className="rounded-2xl border border-neutral-200 bg-white p-4 transition-all duration-200 hover:border-[#1b120c]/50"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-[0.35em] text-neutral-500">
                          <span>{ideologyLabel[article.ideology]}</span>
                          {renderBiasBadge(article.bias, 'text-[#1b120c] border-[#1b120c]/40 bg-[#1b120c]/5')}
                        </div>
                        <h3 className="mt-2 font-semibold text-[#1b120c] line-clamp-2">{article.title}</h3>
                        <p className="mt-1 text-sm text-[#1b120c]/75 line-clamp-2">{article.lead}</p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {secondaryIssueCards.length > 0 && (
                <div className="grid gap-4 md:grid-cols-3">
                  {secondaryIssueCards.map((card) => (
                    <button
                      key={card.issue}
                      onClick={() => handleFeaturedIssueSelect(card.issue)}
                      className={`text-left rounded-3xl border border-neutral-200 bg-white p-4 transition-all duration-200 ${highlightedIssue === card.issue ? 'border-[#1b120c] shadow-lg shadow-[#1b120c]/10' : 'hover:border-[#1b120c]/40'}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-[0.35em] text-neutral-500">
                        <span>{ideologyLabel[card.article.ideology]}</span>
                        {renderBiasBadge(card.article.bias, 'text-[#1b120c] border-[#1b120c]/40 bg-[#1b120c]/5')}
                      </div>
                      <h4 className="mt-2 font-display text-xl text-[#1b120c] line-clamp-2">{card.issue}</h4>
                      <p className="mt-2 text-sm text-[#1b120c]/75 line-clamp-2">{card.article.title}</p>
                      <span className="mt-3 inline-flex text-[11px] uppercase tracking-[0.3em] text-neutral-500">{card.total}개 기사</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <aside className="space-y-6" id="blindspot-section">
              <BlindspotFeed />
              {trendingKeywords.length > 0 && (
                <DailyBriefing articles={filteredArticles} trendingKeywords={trendingKeywords} savedKeywords={savedKeywords} className="xl:sticky xl:top-4" />
              )}
            </aside>
          </div>
        </section>

      </main>
    </div>
  );
};

export default Index;
