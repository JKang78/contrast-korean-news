import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { ArticleCard } from "@/components/ArticleCard";
import { RelatedKeywords } from "@/components/RelatedKeywords";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { Article, Ideology } from "@/types/news";
import { ArrowLeft, TrendingUp, BarChart3 } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { getTrendingKeywords } from "@/lib/mockData";

const IDEOLOGY_COLORS = {
  LEFT: "hsl(var(--ideology-left))",
  CENTER: "hsl(var(--ideology-center))",
  RIGHT: "hsl(var(--ideology-right))",
};

type SortOption = "latest" | "oldest" | "ideology-left" | "ideology-right";

const KeywordDetail = () => {
  const { keyword } = useParams<{ keyword: string }>();
  const navigate = useNavigate();
  const [articles, setArticles] = useState<Article[]>([]);
  const [allArticles, setAllArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIdeology, setSelectedIdeology] = useState<Ideology | "ALL">("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("latest");

  useEffect(() => {
    if (keyword) {
      fetchArticles();
    }
  }, [keyword]);

  const fetchArticles = async () => {
    if (!keyword) return;
    
    setLoading(true);

    // Calculate date 5 days ago
    const fiveDaysAgo = new Date();
    fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);

    // Fetch keyword-specific articles
    const { data, error } = await supabase
      .from('articles')
      .select('*')
      .contains('keywords', [decodeURIComponent(keyword)])
      .gte('published_at', fiveDaysAgo.toISOString())
      .order('published_at', { ascending: false });

    if (error) {
      console.error('Error fetching articles:', error);
    } else if (data) {
      const transformedArticles: Article[] = data.map(article => ({
        id: article.id,
        sourceId: article.source_id,
        title: article.title,
        lead: article.lead,
        url: article.url,
        publishedAt: article.published_at,
        thumbnail: article.thumbnail,
        topic: article.topic as any,
        ideology: article.ideology as Ideology,
        score: article.score as any,
        keywords: article.keywords,
      }));
      setArticles(transformedArticles);
    }

    // Fetch all articles for keyword recommendations
    const fiveDaysAgoForAll = new Date();
    fiveDaysAgoForAll.setDate(fiveDaysAgoForAll.getDate() - 5);
    
    const { data: allData } = await supabase
      .from('articles')
      .select('*')
      .gte('published_at', fiveDaysAgoForAll.toISOString())
      .order('published_at', { ascending: false })
      .limit(500);

    if (allData) {
      const transformedAll: Article[] = allData.map(article => ({
        id: article.id,
        sourceId: article.source_id,
        title: article.title,
        lead: article.lead,
        url: article.url,
        publishedAt: article.published_at,
        thumbnail: article.thumbnail,
        topic: article.topic as any,
        ideology: article.ideology as Ideology,
        score: article.score as any,
        keywords: article.keywords,
      }));
      setAllArticles(transformedAll);
    }

    setLoading(false);
  };

  const filteredAndSortedArticles = useMemo(() => {
    let filtered = articles;

    // 성향 필터
    if (selectedIdeology !== "ALL") {
      filtered = filtered.filter(a => a.ideology === selectedIdeology);
    }

    // 정렬
    const sorted = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case "latest":
          return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
        case "oldest":
          return new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime();
        case "ideology-left":
          return a.score - b.score; // 낮은 점수(진보)부터
        case "ideology-right":
          return b.score - a.score; // 높은 점수(보수)부터
        default:
          return 0;
      }
    });

    return sorted;
  }, [articles, selectedIdeology, sortBy]);

  const ideologyStats = useMemo(() => {
    const left = articles.filter(a => a.ideology === 'LEFT').length;
    const center = articles.filter(a => a.ideology === 'CENTER').length;
    const right = articles.filter(a => a.ideology === 'RIGHT').length;

    return [
      { name: '진보', value: left, color: IDEOLOGY_COLORS.LEFT, ideology: 'LEFT' },
      { name: '중도', value: center, color: IDEOLOGY_COLORS.CENTER, ideology: 'CENTER' },
      { name: '보수', value: right, color: IDEOLOGY_COLORS.RIGHT, ideology: 'RIGHT' },
    ];
  }, [articles]);

  const allKeywords = useMemo(() => 
    getTrendingKeywords(allArticles), 
    [allArticles]
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8 max-w-7xl">
          <Skeleton className="h-8 w-64 mb-6" />
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <Skeleton key={i} className="h-96" />
            ))}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 py-8 max-w-7xl">
        {/* 헤더 */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            className="mb-4 gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            돌아가기
          </Button>

          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-4xl md:text-5xl font-display font-bold mb-3 text-foreground flex items-center gap-3">
                <TrendingUp className="h-8 w-8 text-primary" />
                {decodeURIComponent(keyword || '')}
              </h1>
              <p className="text-lg text-muted-foreground">
                총 {articles.length}개의 기사
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_350px]">
          {/* 메인 콘텐츠 */}
          <div className="space-y-6">
            {/* 필터 & 정렬 */}
            <Card className="bg-card/80 backdrop-blur-sm border-border/40">
              <CardContent className="pt-6">
                <div className="flex flex-wrap gap-4 items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-muted-foreground">성향:</span>
                    <div className="flex gap-2">
                      <Badge
                        variant={selectedIdeology === "ALL" ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => setSelectedIdeology("ALL")}
                      >
                        전체 ({articles.length})
                      </Badge>
                      {ideologyStats.map(stat => (
                        <Badge
                          key={stat.ideology}
                          variant={selectedIdeology === stat.ideology ? "default" : "outline"}
                          className="cursor-pointer"
                          onClick={() => setSelectedIdeology(stat.ideology as Ideology)}
                        >
                          {stat.name} ({stat.value})
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-muted-foreground">정렬:</span>
                    <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortOption)}>
                      <SelectTrigger className="w-[160px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="latest">최신순</SelectItem>
                        <SelectItem value="oldest">오래된순</SelectItem>
                        <SelectItem value="ideology-left">진보순</SelectItem>
                        <SelectItem value="ideology-right">보수순</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 기사 목록 */}
            {filteredAndSortedArticles.length === 0 ? (
              <Card className="bg-card/80 backdrop-blur-sm border-border/40">
                <CardContent className="text-center py-12">
                  <p className="text-lg text-muted-foreground">
                    해당 조건의 기사가 없습니다
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {filteredAndSortedArticles.map(article => (
                  <ArticleCard key={article.id} article={article} />
                ))}
              </div>
            )}
          </div>

          {/* 사이드바 통계 */}
          <aside className="space-y-6">
            {/* AI 관련 키워드 추천 */}
            <div className="sticky top-24 space-y-6">
              <RelatedKeywords 
                currentKeyword={decodeURIComponent(keyword || '')}
                articles={articles}
                allKeywords={allKeywords}
              />

              {/* 성향 분포 */}
            <Card className="bg-card/80 backdrop-blur-sm border-border/40">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  성향 분포
                </CardTitle>
                <CardDescription>
                  "{decodeURIComponent(keyword || '')}" 키워드
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={ideologyStats}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => 
                        percent > 0 ? `${name} ${(percent * 100).toFixed(0)}%` : ''
                      }
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {ideologyStats.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="space-y-3">
                  {ideologyStats.map(stat => (
                    <div key={stat.ideology} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: stat.color }}
                        />
                        <span className="text-sm font-medium">{stat.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold">{stat.value}</span>
                        <span className="text-xs text-muted-foreground">
                          ({articles.length > 0 ? ((stat.value / articles.length) * 100).toFixed(1) : 0}%)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* 성향 밸런스 바 */}
                <div className="space-y-2 pt-4 border-t border-border/40">
                  <p className="text-sm font-medium text-muted-foreground">성향 밸런스</p>
                  <div className="relative h-4 bg-secondary/60 rounded-full overflow-hidden flex">
                    {ideologyStats.map(stat => (
                      stat.value > 0 && (
                        <div
                          key={stat.ideology}
                          className="h-full transition-all duration-500"
                          style={{
                            width: `${(stat.value / articles.length) * 100}%`,
                            backgroundColor: stat.color
                          }}
                        />
                      )
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default KeywordDetail;
