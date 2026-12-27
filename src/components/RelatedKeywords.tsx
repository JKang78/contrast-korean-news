import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { Lightbulb, ExternalLink, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Recommendation {
  keyword: string;
  reason: string;
  relevance: number;
}

interface RelatedKeywordsProps {
  currentKeyword: string;
  articles: any[];
  allKeywords: string[];
}

export const RelatedKeywords = ({ currentKeyword, articles, allKeywords }: RelatedKeywordsProps) => {
  const { toast } = useToast();
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecommendations();
  }, [currentKeyword]);

  const fetchRecommendations = async () => {
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('suggest-keywords', {
        body: {
          keyword: currentKeyword,
          allKeywords: allKeywords,
          articles: articles
        }
      });

      if (error) {
        console.error('Error fetching recommendations:', error);
        
        if (error.message?.includes('429')) {
          toast({
            title: '요청 한도 초과',
            description: 'AI 추천 서비스 요청이 너무 많습니다. 잠시 후 다시 시도해주세요.',
            variant: 'destructive',
          });
        } else if (error.message?.includes('402')) {
          toast({
            title: '서비스 이용 불가',
            description: 'AI 추천 크레딧이 부족합니다.',
            variant: 'destructive',
          });
        } else {
          toast({
            title: '추천 실패',
            description: '관련 키워드를 가져오는데 실패했습니다.',
            variant: 'destructive',
          });
        }
      } else if (data?.recommendations) {
        setRecommendations(data.recommendations.sort((a: Recommendation, b: Recommendation) => 
          b.relevance - a.relevance
        ));
      }
    } catch (err) {
      console.error('Unexpected error:', err);
      toast({
        title: '오류',
        description: '예상치 못한 오류가 발생했습니다.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card className="bg-card/80 backdrop-blur-sm border-border/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI 추천 관련 키워드
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {[1, 2, 3, 4, 5].map(i => (
            <Skeleton key={i} className="h-20" />
          ))}
        </CardContent>
      </Card>
    );
  }

  if (recommendations.length === 0) {
    return (
      <Card className="bg-card/80 backdrop-blur-sm border-border/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI 추천 관련 키워드
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            추천 키워드를 가져올 수 없습니다
          </p>
          <Button 
            onClick={fetchRecommendations}
            variant="outline"
            size="sm"
            className="w-full"
          >
            다시 시도
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card/80 backdrop-blur-sm border-border/40">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          AI 추천 관련 키워드
        </CardTitle>
        <CardDescription>
          "{currentKeyword}"와 관련된 다른 키워드
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {recommendations.map((rec, index) => (
          <Link 
            key={rec.keyword}
            to={`/keyword/${encodeURIComponent(rec.keyword)}`}
          >
            <div className="group p-3 rounded-lg border border-border/40 hover:border-primary/40 hover:bg-secondary/50 transition-all cursor-pointer">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <Badge 
                    variant="outline" 
                    className="shrink-0 bg-primary/10 border-primary/20"
                  >
                    #{index + 1}
                  </Badge>
                  <span className="font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                    {rec.keyword}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0 ml-auto" />
                </div>
              </div>
              
              <div className="flex items-start gap-2 text-sm">
                <Lightbulb className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <p className="text-muted-foreground leading-relaxed">
                  {rec.reason}
                </p>
              </div>
              
              <div className="mt-2 flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-primary/50 to-primary rounded-full transition-all"
                    style={{ width: `${rec.relevance * 10}%` }}
                  />
                </div>
                <span className="text-xs text-muted-foreground font-medium">
                  {rec.relevance}/10
                </span>
              </div>
            </div>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
};
