import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, X, Star, LogIn } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface KeywordManagerProps {
  trendingKeywords: string[];
  onKeywordSelect?: (keyword: string) => void;
}

export const KeywordManager = ({ trendingKeywords, onKeywordSelect }: KeywordManagerProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [savedKeywords, setSavedKeywords] = useState<string[]>([]);
  const [newKeyword, setNewKeyword] = useState("");
  const [loading, setLoading] = useState(false);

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
      console.error('Error fetching keywords:', error);
    } else if (data) {
      setSavedKeywords(data.map(d => d.keyword));
    }
  };

  const addKeyword = async (keyword: string) => {
    if (!user) {
      toast({
        title: '로그인 필요',
        description: '키워드를 저장하려면 로그인해주세요.',
      });
      navigate('/auth');
      return;
    }

    if (!keyword.trim()) return;

    if (savedKeywords.includes(keyword)) {
      toast({
        title: '이미 저장됨',
        description: '이미 저장된 키워드입니다.',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);

    const { error } = await supabase
      .from('user_keywords')
      .insert({
        user_id: user.id,
        keyword: keyword.trim(),
      });

    if (error) {
      toast({
        title: '오류',
        description: '키워드 저장에 실패했습니다.',
        variant: 'destructive',
      });
    } else {
      setSavedKeywords([...savedKeywords, keyword.trim()]);
      setNewKeyword("");
      toast({
        title: '저장 완료',
        description: '관심 키워드가 저장되었습니다.',
      });
    }

    setLoading(false);
  };

  const removeKeyword = async (keyword: string) => {
    if (!user) return;

    setLoading(true);

    const { error } = await supabase
      .from('user_keywords')
      .delete()
      .eq('user_id', user.id)
      .eq('keyword', keyword);

    if (error) {
      toast({
        title: '오류',
        description: '키워드 삭제에 실패했습니다.',
        variant: 'destructive',
      });
    } else {
      setSavedKeywords(savedKeywords.filter(k => k !== keyword));
      toast({
        title: '삭제 완료',
        description: '키워드가 삭제되었습니다.',
      });
    }

    setLoading(false);
  };

  if (!user) {
    return (
      <Card className="bg-card/95 backdrop-blur-xl border-border/50">
        <CardHeader className="text-center space-y-4 pb-6">
          <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
            <Star className="h-6 w-6 text-primary" />
          </div>
          <div>
            <CardTitle className="text-xl font-display">관심 키워드 저장</CardTitle>
            <CardDescription className="mt-2">
              로그인하고 맞춤형 뉴스 브리핑을 받아보세요
            </CardDescription>
          </div>
          <Button onClick={() => navigate('/auth')} className="gap-2">
            <LogIn className="h-4 w-4" />
            로그인하기
          </Button>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="bg-card/95 backdrop-blur-xl border-border/50">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Star className="h-5 w-5 text-primary" />
          <CardTitle className="text-xl font-display">관심 키워드</CardTitle>
        </div>
        <CardDescription>
          관심 있는 키워드를 저장하고 맞춤형 브리핑을 받아보세요
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* 새 키워드 추가 */}
        <div className="flex gap-2">
          <Input
            placeholder="키워드 입력..."
            value={newKeyword}
            onChange={(e) => setNewKeyword(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                addKeyword(newKeyword);
              }
            }}
            disabled={loading}
            className="flex-1"
          />
          <Button
            onClick={() => addKeyword(newKeyword)}
            disabled={loading || !newKeyword.trim()}
            size="icon"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        {/* 저장된 키워드 목록 */}
        {savedKeywords.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">
              저장된 키워드 ({savedKeywords.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {savedKeywords.map((keyword) => (
                <Badge
                  key={keyword}
                  variant="secondary"
                  className="pl-3 pr-1 py-1.5 gap-2 cursor-pointer hover:bg-primary/10 transition-colors"
                  onClick={() => onKeywordSelect?.(keyword)}
                >
                  <span>{keyword}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeKeyword(keyword);
                    }}
                    className="hover:bg-destructive/20 rounded-sm p-0.5 transition-colors"
                    disabled={loading}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* 인기 키워드 추천 */}
        {trendingKeywords.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-border/40">
            <p className="text-sm font-medium text-muted-foreground">
              인기 키워드에서 추가
            </p>
            <div className="flex flex-wrap gap-2">
              {trendingKeywords
                .filter(k => !savedKeywords.includes(k))
                .slice(0, 8)
                .map((keyword) => (
                  <Badge
                    key={keyword}
                    variant="outline"
                    className="cursor-pointer hover:bg-secondary transition-colors"
                    onClick={() => addKeyword(keyword)}
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    {keyword}
                  </Badge>
                ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
