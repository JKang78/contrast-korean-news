import { useState, useEffect, useMemo, useCallback } from "react";
import { Header } from "@/components/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { Article, Topic, Ideology } from "@/types/news";
import { Network, TrendingUp, Filter, X, Layers } from "lucide-react";
import { useNavigate } from "react-router-dom";
import ForceGraph2D from "react-force-graph-2d";
import { UndirectedGraph } from "graphology";

import louvain from "graphology-communities-louvain";

interface GraphNode {
  id: string;
  name: string;
  val: number;
  color: string;
  community?: number;
}

interface GraphLink {
  source: string;
  target: string;
  value: number;
}

interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

interface Community {
  id: number;
  keywords: string[];
  color: string;
  size: number;
}

// 커뮤니티 색상 팔레트
const COMMUNITY_COLORS = [
  'hsl(var(--primary))',
  'hsl(var(--ideology-left))',
  'hsl(var(--ideology-right))',
  'hsl(var(--ideology-center))',
  '#8b5cf6', // purple
  '#ec4899', // pink
  '#f59e0b', // amber
  '#10b981', // emerald
  '#3b82f6', // blue
  '#f97316', // orange
  '#06b6d4', // cyan
  '#84cc16', // lime
];

const getNodeColor = (count: number): string => {
  if (count >= 20) return 'hsl(var(--primary))';
  if (count >= 10) return 'hsl(var(--ideology-left))';
  if (count >= 5) return 'hsl(var(--ideology-center))';
  return 'hsl(var(--muted-foreground))';
};

const KeywordNetwork = () => {
  const navigate = useNavigate();
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [minConnections, setMinConnections] = useState([3]);
  const [selectedTopic, setSelectedTopic] = useState<Topic | "ALL">("ALL");
  const [selectedIdeology, setSelectedIdeology] = useState<Ideology | "ALL">("ALL");
  const [selectedCommunity, setSelectedCommunity] = useState<number | null>(null);
  const [highlightNodes, setHighlightNodes] = useState<Set<string>>(new Set());
  const [highlightLinks, setHighlightLinks] = useState<Set<string>>(new Set());
  const [hoverNode, setHoverNode] = useState<GraphNode | null>(null);

  useEffect(() => {
    fetchArticles();
  }, []);

  const fetchArticles = async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from('articles')
      .select('*')
      .order('published_at', { ascending: false })
      .limit(500);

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
        ideology: article.ideology as any,
        score: article.score as any,
        keywords: article.keywords,
      }));
      setArticles(transformedArticles);
    }

    setLoading(false);
  };

  const graphData = useMemo<GraphData>(() => {
    // 필터링된 기사
    const filteredArticles = articles.filter(article => {
      const matchesTopic = selectedTopic === "ALL" || article.topic === selectedTopic;
      const matchesIdeology = selectedIdeology === "ALL" || article.ideology === selectedIdeology;
      return matchesTopic && matchesIdeology;
    });

    // 키워드별 등장 횟수 계산
    const keywordCounts = new Map<string, number>();
    const keywordConnections = new Map<string, Map<string, number>>();

    filteredArticles.forEach(article => {
      const keywords = article.keywords;

      // 각 키워드 등장 횟수
      keywords.forEach(keyword => {
        keywordCounts.set(keyword, (keywordCounts.get(keyword) || 0) + 1);
      });

      // 키워드 간 연결 (같은 기사에 함께 등장)
      for (let i = 0; i < keywords.length; i++) {
        for (let j = i + 1; j < keywords.length; j++) {
          const key1 = keywords[i];
          const key2 = keywords[j];

          if (!keywordConnections.has(key1)) {
            keywordConnections.set(key1, new Map());
          }
          if (!keywordConnections.has(key2)) {
            keywordConnections.set(key2, new Map());
          }

          const connections1 = keywordConnections.get(key1)!;
          const connections2 = keywordConnections.get(key2)!;

          connections1.set(key2, (connections1.get(key2) || 0) + 1);
          connections2.set(key1, (connections2.get(key1) || 0) + 1);
        }
      }
    });

    // 노드 생성 (최소 등장 횟수 필터)
    const nodeArray = Array.from(keywordCounts.entries())
      .filter(([_, count]) => count >= minConnections[0])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 50); // 상위 50개만

    // Graphology 그래프 생성 (커뮤니티 감지용)
    const graph = new UndirectedGraph();
    
    nodeArray.forEach(([keyword]) => {
      try {
        (graph as any).addNode(keyword);
      } catch (e) {
        // 노드가 이미 존재하는 경우 무시
      }
    });

    // 링크 생성 및 그래프에 엣지 추가
    const links: GraphLink[] = [];
    const nodeIds = new Set(nodeArray.map(([keyword]) => keyword));

    keywordConnections.forEach((connections, source) => {
      if (!nodeIds.has(source)) return;

      connections.forEach((count, target) => {
        if (!nodeIds.has(target)) return;
        if (source >= target) return; // 중복 방지

        if (count >= minConnections[0]) {
          links.push({
            source,
            target,
            value: count,
          });
          
          // 그래프에 엣지 추가
          try {
            if (!(graph as any).hasEdge(source, target)) {
              (graph as any).addEdge(source, target, { weight: count });
            }
          } catch (e) {
            // 엣지 추가 실패 시 무시
          }
        }
      });
    });

    // Louvain 알고리즘으로 커뮤니티 감지
    const communities = louvain(graph);

    // 노드에 커뮤니티 정보 추가
    const nodes: GraphNode[] = nodeArray.map(([keyword, count]) => {
      const communityId = communities[keyword] || 0;
      return {
        id: keyword,
        name: keyword,
        val: Math.log(count + 1) * 3,
        color: COMMUNITY_COLORS[communityId % COMMUNITY_COLORS.length],
        community: communityId,
      };
    });

    return { nodes, links };
  }, [articles, minConnections, selectedTopic, selectedIdeology]);

  // 커뮤니티 정보 추출
  const communities = useMemo<Community[]>(() => {
    const communityMap = new Map<number, string[]>();

    graphData.nodes.forEach(node => {
      const communityId = node.community ?? 0;
      if (!communityMap.has(communityId)) {
        communityMap.set(communityId, []);
      }
      communityMap.get(communityId)!.push(node.id);
    });

    return Array.from(communityMap.entries())
      .map(([id, keywords]) => ({
        id,
        keywords,
        color: COMMUNITY_COLORS[id % COMMUNITY_COLORS.length],
        size: keywords.length,
      }))
      .sort((a, b) => b.size - a.size);
  }, [graphData]);

  const getNodeColor = (count: number): string => {
    if (count >= 20) return 'hsl(var(--primary))';
    if (count >= 10) return 'hsl(var(--ideology-left))';
    if (count >= 5) return 'hsl(var(--ideology-center))';
    return 'hsl(var(--muted-foreground))';
  };

  // 필터링된 그래프 데이터
  const filteredGraphData = useMemo(() => {
    if (selectedCommunity === null) {
      return graphData;
    }

    const communityNodes = new Set(
      graphData.nodes
        .filter(n => n.community === selectedCommunity)
        .map(n => n.id)
    );

    return {
      nodes: graphData.nodes.filter(n => communityNodes.has(n.id)),
      links: graphData.links.filter(l => {
        const sourceId = typeof l.source === 'string' ? l.source : (l.source as any).id;
        const targetId = typeof l.target === 'string' ? l.target : (l.target as any).id;
        return communityNodes.has(sourceId) && communityNodes.has(targetId);
      }),
    };
  }, [graphData, selectedCommunity]);

  const handleNodeHover = useCallback((node: GraphNode | null) => {
    setHoverNode(node);

    if (node) {
      const neighbors = new Set<string>();
      const linkIds = new Set<string>();

      filteredGraphData.links.forEach(link => {
        if (link.source === node.id || (typeof link.source === 'object' && (link.source as any).id === node.id)) {
          const targetId = typeof link.target === 'string' ? link.target : (link.target as any).id;
          neighbors.add(targetId);
          linkIds.add(`${node.id}-${targetId}`);
        }
        if (link.target === node.id || (typeof link.target === 'object' && (link.target as any).id === node.id)) {
          const sourceId = typeof link.source === 'string' ? link.source : (link.source as any).id;
          neighbors.add(sourceId);
          linkIds.add(`${sourceId}-${node.id}`);
        }
      });

      neighbors.add(node.id);
      setHighlightNodes(neighbors);
      setHighlightLinks(linkIds);
    } else {
      setHighlightNodes(new Set());
      setHighlightLinks(new Set());
    }
  }, [filteredGraphData.links]);

  const handleNodeClick = useCallback((node: GraphNode) => {
    navigate(`/keyword/${encodeURIComponent(node.id)}`);
  }, [navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-8 max-w-7xl">
          <Skeleton className="h-12 w-96 mb-6" />
          <Skeleton className="h-[600px]" />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary/5">
      <Header />
      
      <main className="container mx-auto px-4 py-8 max-w-[1800px]">
        {/* 헤더 섹션 */}
        <div className="mb-8 space-y-6">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div className="space-y-2">
              <h1 className="text-4xl md:text-5xl font-display font-bold text-foreground flex items-center gap-3">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <Network className="h-8 w-8 text-primary" />
                </div>
                키워드 네트워크
              </h1>
              <p className="text-lg text-muted-foreground max-w-2xl">
                뉴스 키워드 간의 연결 관계를 시각적으로 탐색하고 트렌드를 발견하세요
              </p>
            </div>

            {/* 통계 요약 카드 */}
            <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
              <CardContent className="pt-4 px-6 pb-4">
                <div className="flex gap-6 items-center">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-primary">{filteredGraphData.nodes.length}</div>
                    <div className="text-xs text-muted-foreground font-medium">키워드</div>
                  </div>
                  <div className="h-10 w-px bg-border/50" />
                  <div className="text-center">
                    <div className="text-3xl font-bold text-primary">{filteredGraphData.links.length}</div>
                    <div className="text-xs text-muted-foreground font-medium">연결</div>
                  </div>
                  <div className="h-10 w-px bg-border/50" />
                  <div className="text-center">
                    <div className="text-3xl font-bold text-primary">{communities.length}</div>
                    <div className="text-xs text-muted-foreground font-medium">커뮤니티</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 활성 필터 표시 */}
          {(selectedTopic !== "ALL" || selectedIdeology !== "ALL" || selectedCommunity !== null) && (
            <div className="flex items-center gap-2 flex-wrap p-4 bg-secondary/30 rounded-xl border border-border/50 animate-fade-in">
              <span className="text-sm font-medium text-foreground">활성 필터:</span>
              {selectedTopic !== "ALL" && (
                <Badge variant="secondary" className="gap-2 px-3 py-1 bg-background/80 hover:bg-background">
                  주제: {selectedTopic}
                  <X 
                    className="h-3 w-3 cursor-pointer hover:text-destructive transition-colors" 
                    onClick={() => setSelectedTopic("ALL")}
                  />
                </Badge>
              )}
              {selectedIdeology !== "ALL" && (
                <Badge variant="secondary" className="gap-2 px-3 py-1 bg-background/80 hover:bg-background">
                  성향: {selectedIdeology === "LEFT" ? "진보" : selectedIdeology === "CENTER" ? "중도" : "보수"}
                  <X 
                    className="h-3 w-3 cursor-pointer hover:text-destructive transition-colors" 
                    onClick={() => setSelectedIdeology("ALL")}
                  />
                </Badge>
              )}
              {selectedCommunity !== null && (
                <Badge variant="secondary" className="gap-2 px-3 py-1 bg-background/80 hover:bg-background">
                  커뮤니티 #{selectedCommunity + 1}
                  <X 
                    className="h-3 w-3 cursor-pointer hover:text-destructive transition-colors" 
                    onClick={() => setSelectedCommunity(null)}
                  />
                </Badge>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSelectedTopic("ALL");
                  setSelectedIdeology("ALL");
                  setSelectedCommunity(null);
                }}
                className="ml-auto text-muted-foreground hover:text-foreground"
              >
                모두 초기화
              </Button>
            </div>
          )}
        </div>


        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          {/* 네트워크 그래프 */}
          <Card className="bg-card/50 backdrop-blur-sm border-border/50 overflow-hidden shadow-xl hover:shadow-2xl transition-shadow duration-300">
            <CardHeader className="pb-3 border-b border-border/50 bg-gradient-to-r from-secondary/20 to-transparent">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl font-semibold flex items-center gap-2">
                  <Layers className="h-5 w-5 text-primary" />
                  네트워크 시각화
                </CardTitle>
                <Badge variant="outline" className="text-xs">
                  Interactive
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="h-[700px] bg-gradient-to-br from-secondary/5 to-transparent relative">
                <ForceGraph2D
                  graphData={filteredGraphData}
                  nodeLabel="name"
                  nodeAutoColorBy="color"
                  nodeCanvasObject={(node: any, ctx, globalScale) => {
                    const label = node.name;
                    const fontSize = 12 / globalScale;
                    ctx.font = `${fontSize}px Sans-Serif`;
                    
                    const isHighlighted = highlightNodes.size === 0 || highlightNodes.has(node.id);
                    const opacity = isHighlighted ? 1 : 0.2;

                    // 노드 원
                    ctx.beginPath();
                    ctx.arc(node.x, node.y, node.val, 0, 2 * Math.PI, false);
                    ctx.fillStyle = node.color;
                    ctx.globalAlpha = opacity;
                    ctx.fill();

                    // 테두리
                    if (hoverNode?.id === node.id) {
                      ctx.strokeStyle = 'hsl(var(--primary))';
                      ctx.lineWidth = 3 / globalScale;
                      ctx.stroke();
                    }

                    // 라벨
                    if (globalScale > 1.5 || hoverNode?.id === node.id) {
                      ctx.textAlign = 'center';
                      ctx.textBaseline = 'middle';
                      ctx.fillStyle = 'hsl(var(--foreground))';
                      ctx.globalAlpha = opacity;
                      ctx.fillText(label, node.x, node.y + node.val + fontSize);
                    }

                    ctx.globalAlpha = 1;
                  }}
                  linkWidth={(link: any) => {
                    const linkId1 = `${link.source.id || link.source}-${link.target.id || link.target}`;
                    const linkId2 = `${link.target.id || link.target}-${link.source.id || link.source}`;
                    const isHighlighted = highlightLinks.has(linkId1) || highlightLinks.has(linkId2);
                    return isHighlighted ? 3 : 1;
                  }}
                  linkColor={(link: any) => {
                    const linkId1 = `${link.source.id || link.source}-${link.target.id || link.target}`;
                    const linkId2 = `${link.target.id || link.target}-${link.source.id || link.source}`;
                    const isHighlighted = highlightLinks.size === 0 || highlightLinks.has(linkId1) || highlightLinks.has(linkId2);
                    return isHighlighted ? 'hsl(var(--primary) / 0.6)' : 'hsl(var(--border))';
                  }}
                  onNodeHover={handleNodeHover}
                  onNodeClick={handleNodeClick}
                  enableNodeDrag={true}
                  cooldownTime={3000}
                  d3VelocityDecay={0.3}
                />

                {/* 안내 텍스트 */}
                <div className="absolute bottom-4 left-4 right-4 bg-card/95 backdrop-blur-md px-4 py-3 rounded-xl border border-border/50 shadow-lg">
                  <div className="flex items-start gap-2">
                    <TrendingUp className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      <span className="font-semibold text-foreground">인터랙션 가이드:</span> 노드를 드래그하여 이동하거나 클릭하여 상세 페이지로 이동할 수 있습니다
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 컨트롤 & 정보 */}
          <div className="space-y-4">
            {/* 필터 컨트롤 */}
            <Card className="bg-card/50 backdrop-blur-sm border-border/50 shadow-lg">
              <CardHeader className="pb-3 bg-gradient-to-r from-secondary/20 to-transparent border-b border-border/50">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Filter className="h-5 w-5 text-primary" />
                  필터
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5 pt-5">
                {/* 주제 필터 */}
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-foreground">주제 선택</label>
                  <Select value={selectedTopic} onValueChange={(value) => setSelectedTopic(value as Topic | "ALL")}>
                    <SelectTrigger className="bg-background/50 hover:bg-background transition-colors">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">전체</SelectItem>
                      <SelectItem value="정치">정치</SelectItem>
                      <SelectItem value="경제">경제</SelectItem>
                      <SelectItem value="사회">사회</SelectItem>
                      <SelectItem value="국제">국제</SelectItem>
                      <SelectItem value="문화">문화</SelectItem>
                      <SelectItem value="IT/과학">IT/과학</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* 성향 필터 */}
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-foreground">언론 성향</label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant={selectedIdeology === "ALL" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedIdeology("ALL")}
                      className="transition-all duration-200"
                    >
                      전체
                    </Button>
                    <Button
                      variant={selectedIdeology === "LEFT" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedIdeology("LEFT")}
                      className="transition-all duration-200"
                    >
                      진보
                    </Button>
                    <Button
                      variant={selectedIdeology === "CENTER" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedIdeology("CENTER")}
                      className="transition-all duration-200"
                    >
                      중도
                    </Button>
                    <Button
                      variant={selectedIdeology === "RIGHT" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedIdeology("RIGHT")}
                      className="transition-all duration-200"
                    >
                      보수
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>


            {/* 연결 강도 필터 - 필터 카드 안으로 통합 */}
            <Card className="bg-card/50 backdrop-blur-sm border-border/50 shadow-lg">
              <CardHeader className="pb-3 bg-gradient-to-r from-secondary/20 to-transparent border-b border-border/50">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">연결 강도</CardTitle>
                  <Badge variant="secondary" className="font-mono">{minConnections[0]}+</Badge>
                </div>
                <CardDescription>
                  최소 {minConnections[0]}번 이상 함께 등장
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5">
                <Slider
                  value={minConnections}
                  onValueChange={setMinConnections}
                  min={1}
                  max={10}
                  step={1}
                  className="cursor-pointer"
                />
                <div className="flex justify-between text-xs text-muted-foreground mt-3">
                  <span>약한 연결</span>
                  <span>강한 연결</span>
                </div>
              </CardContent>
            </Card>


            {/* 커뮤니티 목록 */}
            <Card className="bg-card/50 backdrop-blur-sm border-border/50 shadow-lg">
              <CardHeader className="pb-3 bg-gradient-to-r from-secondary/20 to-transparent border-b border-border/50">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Layers className="h-5 w-5 text-primary" />
                  키워드 커뮤니티
                </CardTitle>
                <CardDescription>
                  AI가 감지한 {communities.length}개 연관 그룹
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
                  {communities.map((community, index) => (
                    <button
                      key={community.id}
                      onClick={() => setSelectedCommunity(
                        selectedCommunity === community.id ? null : community.id
                      )}
                      className={`w-full text-left p-3 rounded-xl border-2 transition-all duration-200 hover:shadow-md group ${
                        selectedCommunity === community.id
                          ? 'border-primary bg-primary/5 shadow-md scale-[1.02]'
                          : 'border-border/50 hover:border-primary/50 bg-background/50'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <div 
                          className="w-4 h-4 rounded-full ring-2 ring-primary/30 ring-offset-2 ring-offset-card flex-shrink-0"
                          style={{ backgroundColor: community.color }}
                        />
                        <span className="font-semibold text-sm text-foreground">
                          커뮤니티 #{index + 1}
                        </span>
                        <Badge variant="outline" className="ml-auto text-xs">
                          {community.size}개
                        </Badge>
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {community.keywords.slice(0, 6).map((keyword) => (
                          <span
                            key={keyword}
                            className="text-xs px-2 py-1 rounded-md bg-secondary/50 text-secondary-foreground group-hover:bg-secondary transition-colors"
                          >
                            {keyword}
                          </span>
                        ))}
                        {community.keywords.length > 6 && (
                          <span className="text-xs px-2 py-1 text-muted-foreground font-medium">
                            +{community.keywords.length - 6}
                          </span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>


            {/* 범례 */}
            <Card className="bg-gradient-to-br from-secondary/20 to-secondary/5 border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-foreground">커뮤니티 색상</CardTitle>
                <CardDescription className="text-xs">Louvain 알고리즘으로 감지</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  각 커뮤니티는 고유한 색상으로 표시됩니다. 
                  같은 색상의 키워드들은 뉴스에서 자주 함께 등장하는 연관 키워드입니다.
                </p>
                {hoverNode && (
                  <div className="p-3 bg-primary/10 rounded-lg border border-primary/20 mt-3 animate-fade-in">
                    <h4 className="font-semibold text-primary text-sm mb-1 flex items-center gap-2">
                      {hoverNode.name}
                      {hoverNode.community !== undefined && (
                        <Badge variant="outline" className="text-xs">
                          #{hoverNode.community + 1}
                        </Badge>
                      )}
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      클릭하여 상세 페이지로 이동
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default KeywordNetwork;
