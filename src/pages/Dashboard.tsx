import { useState, useMemo, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Header } from "@/components/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Article, Ideology } from "@/types/news";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { TrendingUp, BarChart3, PieChart as PieChartIcon, Calendar, Star, ExternalLink } from "lucide-react";
import { format, subDays, parseISO } from "date-fns";
import { ko } from "date-fns/locale";
import { Button } from "@/components/ui/button";

const IDEOLOGY_COLORS = {
  LEFT: "hsl(var(--ideology-left))",
  CENTER: "hsl(var(--ideology-center))",
  RIGHT: "hsl(var(--ideology-right))",
};

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [articles, setArticles] = useState<Article[]>([]);
  const [savedKeywords, setSavedKeywords] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedKeyword, setSelectedKeyword] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, [user]);

  const fetchData = async () => {
    setLoading(true);

    // Fetch articles
    const { data: articlesData } = await supabase
      .from('articles')
      .select('*')
      .order('published_at', { ascending: false })
      .limit(500);

    if (articlesData) {
      const transformedArticles: Article[] = articlesData.map(article => ({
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

    // Fetch saved keywords
    if (user) {
      const { data: keywordsData } = await supabase
        .from('user_keywords')
        .select('keyword')
        .eq('user_id', user.id);

      if (keywordsData) {
        setSavedKeywords(keywordsData.map(d => d.keyword));
      }
    }

    setLoading(false);
  };

  // 키워드별 기사 수 통계
  const keywordStats = useMemo(() => {
    const stats = new Map<string, number>();
    
    articles.forEach(article => {
      article.keywords.forEach(keyword => {
        stats.set(keyword, (stats.get(keyword) || 0) + 1);
      });
    });

    return Array.from(stats.entries())
      .map(([keyword, count]) => ({
        keyword,
        count,
        isSaved: savedKeywords.includes(keyword)
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 20);
  }, [articles, savedKeywords]);

  // 시간별 트렌드 (최근 7일)
  const timeSeriesData = useMemo(() => {
    const days = 7;
    const data = [];
    
    for (let i = days - 1; i >= 0; i--) {
      const date = subDays(new Date(), i);
      const dateStr = format(date, 'yyyy-MM-dd');
      
      const dayArticles = articles.filter(article => {
        const articleDate = format(parseISO(article.publishedAt), 'yyyy-MM-dd');
        return articleDate === dateStr;
      });

      data.push({
        date: format(date, 'M/d', { locale: ko }),
        total: dayArticles.length,
        left: dayArticles.filter(a => a.ideology === 'LEFT').length,
        center: dayArticles.filter(a => a.ideology === 'CENTER').length,
        right: dayArticles.filter(a => a.ideology === 'RIGHT').length,
      });
    }

    return data;
  }, [articles]);

  // 성향별 분포
  const ideologyDistribution = useMemo(() => {
    const filterArticles = selectedKeyword
      ? articles.filter(a => a.keywords.includes(selectedKeyword))
      : articles;

    const left = filterArticles.filter(a => a.ideology === 'LEFT').length;
    const center = filterArticles.filter(a => a.ideology === 'CENTER').length;
    const right = filterArticles.filter(a => a.ideology === 'RIGHT').length;

    return [
      { name: '진보', value: left, color: IDEOLOGY_COLORS.LEFT },
      { name: '중도', value: center, color: IDEOLOGY_COLORS.CENTER },
      { name: '보수', value: right, color: IDEOLOGY_COLORS.RIGHT },
    ];
  }, [articles, selectedKeyword]);

  // 저장된 키워드 통계
  const savedKeywordsStats = useMemo(() => {
    return savedKeywords.map(keyword => {
      const keywordArticles = articles.filter(a => a.keywords.includes(keyword));
      return {
        keyword,
        total: keywordArticles.length,
        left: keywordArticles.filter(a => a.ideology === 'LEFT').length,
        center: keywordArticles.filter(a => a.ideology === 'CENTER').length,
        right: keywordArticles.filter(a => a.ideology === 'RIGHT').length,
      };
    }).filter(stat => stat.total > 0);
  }, [articles, savedKeywords]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8 max-w-7xl">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <Skeleton key={i} className="h-64" />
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
        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-3 text-foreground">
            통계 대시보드
          </h1>
          <p className="text-lg text-muted-foreground">
            키워드별 기사 분석 및 트렌드 변화
          </p>
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 lg:w-[600px]">
            <TabsTrigger value="overview" className="gap-2">
              <BarChart3 className="h-4 w-4" />
              <span className="hidden sm:inline">전체 통계</span>
              <span className="sm:hidden">전체</span>
            </TabsTrigger>
            <TabsTrigger value="trends" className="gap-2">
              <TrendingUp className="h-4 w-4" />
              <span className="hidden sm:inline">트렌드</span>
              <span className="sm:hidden">트렌드</span>
            </TabsTrigger>
            <TabsTrigger value="saved" className="gap-2">
              <Star className="h-4 w-4" />
              <span className="hidden sm:inline">관심 키워드</span>
              <span className="sm:hidden">관심</span>
            </TabsTrigger>
          </TabsList>

          {/* 전체 통계 */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <Card className="bg-card/80 backdrop-blur-sm border-border/40">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">총 기사 수</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-foreground">{articles.length}</div>
                </CardContent>
              </Card>

              <Card className="bg-card/80 backdrop-blur-sm border-border/40">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">분석된 키워드</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-foreground">{keywordStats.length}</div>
                </CardContent>
              </Card>

              <Card className="bg-card/80 backdrop-blur-sm border-border/40">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">저장된 키워드</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-primary">{savedKeywords.length}</div>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* 키워드별 기사 수 */}
              <Card className="bg-card/80 backdrop-blur-sm border-border/40">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    인기 키워드 TOP 20
                  </CardTitle>
                  <CardDescription>기사 수 기준</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={keywordStats}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="keyword" 
                        angle={-45} 
                        textAnchor="end" 
                        height={100}
                        stroke="hsl(var(--muted-foreground))"
                        tick={{ fontSize: 12 }}
                      />
                      <YAxis stroke="hsl(var(--muted-foreground))" />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                        cursor={{ fill: 'hsl(var(--muted) / 0.1)' }}
                      />
                      <Bar 
                        dataKey="count" 
                        fill="hsl(var(--primary))"
                        radius={[8, 8, 0, 0]}
                        onClick={(data) => navigate(`/keyword/${encodeURIComponent(data.keyword)}`)}
                        cursor="pointer"
                      />
                    </BarChart>
                  </ResponsiveContainer>
                  <p className="text-xs text-muted-foreground text-center mt-4">
                    💡 막대를 클릭하면 해당 키워드의 상세 페이지로 이동합니다
                  </p>
                </CardContent>
              </Card>

              {/* 성향별 분포 */}
              <Card className="bg-card/80 backdrop-blur-sm border-border/40">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PieChartIcon className="h-5 w-5" />
                    성향별 기사 분포
                  </CardTitle>
                  <CardDescription>
                    {selectedKeyword ? `"${selectedKeyword}" 키워드` : '전체 기사'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={ideologyDistribution}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          outerRadius={100}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {ideologyDistribution.map((entry, index) => (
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
                    
                    <div className="flex flex-wrap gap-2 justify-center">
                      {keywordStats.slice(0, 10).map(stat => (
                        <Link key={stat.keyword} to={`/keyword/${encodeURIComponent(stat.keyword)}`}>
                          <Badge
                            variant={selectedKeyword === stat.keyword ? "default" : "outline"}
                            className="cursor-pointer transition-colors hover:bg-primary/10 gap-1"
                            onClick={() => setSelectedKeyword(
                              selectedKeyword === stat.keyword ? null : stat.keyword
                            )}
                          >
                            {stat.keyword}
                            <ExternalLink className="h-3 w-3" />
                          </Badge>
                        </Link>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* 트렌드 */}
          <TabsContent value="trends" className="space-y-6">
            <Card className="bg-card/80 backdrop-blur-sm border-border/40">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  최근 7일 기사 트렌드
                </CardTitle>
                <CardDescription>일자별 기사 수 및 성향 분포</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={timeSeriesData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="date" 
                      stroke="hsl(var(--muted-foreground))"
                    />
                    <YAxis stroke="hsl(var(--muted-foreground))" />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="total" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={2}
                      name="전체"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="left" 
                      stroke={IDEOLOGY_COLORS.LEFT}
                      strokeWidth={2}
                      name="진보"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="center" 
                      stroke={IDEOLOGY_COLORS.CENTER}
                      strokeWidth={2}
                      name="중도"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="right" 
                      stroke={IDEOLOGY_COLORS.RIGHT}
                      strokeWidth={2}
                      name="보수"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 관심 키워드 통계 */}
          <TabsContent value="saved" className="space-y-6">
            {!user ? (
              <Card className="bg-card/80 backdrop-blur-sm border-border/40">
                <CardHeader className="text-center space-y-4 py-12">
                  <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                    <Star className="h-8 w-8 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-2xl font-display mb-2">로그인이 필요합니다</CardTitle>
                    <CardDescription>
                      관심 키워드 통계를 보려면 로그인해주세요
                    </CardDescription>
                  </div>
                  <Button onClick={() => navigate('/auth')} className="mx-auto">
                    로그인하기
                  </Button>
                </CardHeader>
              </Card>
            ) : savedKeywordsStats.length === 0 ? (
              <Card className="bg-card/80 backdrop-blur-sm border-border/40">
                <CardHeader className="text-center space-y-4 py-12">
                  <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                    <Star className="h-8 w-8 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-2xl font-display mb-2">저장된 키워드가 없습니다</CardTitle>
                    <CardDescription>
                      메인 페이지에서 관심 키워드를 저장해보세요
                    </CardDescription>
                  </div>
                  <Button onClick={() => navigate('/')} variant="outline" className="mx-auto">
                    메인으로 이동
                  </Button>
                </CardHeader>
              </Card>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {savedKeywordsStats.map(stat => (
                  <Link key={stat.keyword} to={`/keyword/${encodeURIComponent(stat.keyword)}`}>
                    <Card className="bg-card/80 backdrop-blur-sm border-border/40 hover:border-primary/40 transition-colors cursor-pointer h-full">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <CardTitle className="flex items-center gap-2">
                              <Star className="h-5 w-5 fill-primary text-primary" />
                              {stat.keyword}
                              <ExternalLink className="h-4 w-4 ml-auto" />
                            </CardTitle>
                            <CardDescription className="mt-1">
                              총 {stat.total}개 기사
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          <div className="relative h-4 bg-secondary/60 rounded-full overflow-hidden flex">
                            {stat.left > 0 && (
                              <div 
                                className="bg-ideology-left h-full"
                                style={{ width: `${(stat.left / stat.total) * 100}%` }}
                              />
                            )}
                            {stat.center > 0 && (
                              <div 
                                className="bg-ideology-center h-full"
                                style={{ width: `${(stat.center / stat.total) * 100}%` }}
                              />
                            )}
                            {stat.right > 0 && (
                              <div 
                                className="bg-ideology-right h-full"
                                style={{ width: `${(stat.right / stat.total) * 100}%` }}
                              />
                            )}
                          </div>
                          
                          <div className="grid grid-cols-3 gap-2 text-sm">
                            <div className="text-center p-2 bg-ideology-left/10 rounded-lg border border-ideology-left/20">
                              <div className="font-semibold text-ideology-left">{stat.left}</div>
                              <div className="text-xs text-muted-foreground">진보</div>
                            </div>
                            <div className="text-center p-2 bg-ideology-center/10 rounded-lg border border-ideology-center/20">
                              <div className="font-semibold text-ideology-center">{stat.center}</div>
                              <div className="text-xs text-muted-foreground">중도</div>
                            </div>
                            <div className="text-center p-2 bg-ideology-right/10 rounded-lg border border-ideology-right/20">
                              <div className="font-semibold text-ideology-right">{stat.right}</div>
                              <div className="text-xs text-muted-foreground">보수</div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Dashboard;
