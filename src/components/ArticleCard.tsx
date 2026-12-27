import { Article } from "@/types/news";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { IdeologyBadge } from "@/components/IdeologyBadge";
import { ArticleFeedback } from "@/components/ArticleFeedback";
import { SourceCredibility } from "@/components/SourceCredibility";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, Clock, Bookmark, BookmarkCheck } from "lucide-react";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { SOURCES } from "@/lib/constants";
import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { isPlaceholderThumbnail } from "@/lib/imageFallback";
import { formatBiasLabel, getBiasBadgeClass } from "@/lib/biasDisplay";

interface ArticleCardProps {
  article: Article;
}


export const ArticleCard = ({ article }: ArticleCardProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const source = SOURCES.find((s) => s.id === article.sourceId);
  const publishedDate = new Date(article.publishedAt);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [resolvedThumbnail, setResolvedThumbnail] = useState<string | null>(
    isPlaceholderThumbnail(article.thumbnail) ? null : article.thumbnail ?? null,
  );
  const [hasTriedFallback, setHasTriedFallback] = useState(false);
  const [isFetchingFallback, setIsFetchingFallback] = useState(false);

  useEffect(() => {
    if (user) {
      checkBookmark();
    }
  }, [user, article.id]);

  useEffect(() => {
    setResolvedThumbnail(isPlaceholderThumbnail(article.thumbnail) ? null : article.thumbnail ?? null);
    setHasTriedFallback(false);
    setIsFetchingFallback(false);
  }, [article.thumbnail, article.id]);

  const fetchFallbackImage = useCallback(async (force = false) => {
    if (!article.url || isFetchingFallback || (!force && hasTriedFallback)) return;

    setIsFetchingFallback(true);
    try {
      const { data, error } = await supabase.functions.invoke<{ imageUrl: string | null }>(
        'fetch-article-image',
        { body: { url: article.url } }
      );

      if (error) {
        console.error('fallback thumbnail error', error);
        return;
      }

      if (data?.imageUrl) {
        setResolvedThumbnail(data.imageUrl);
        await supabase
          .from('articles')
          .update({ thumbnail: data.imageUrl })
          .eq('id', article.id);
      }
    } catch (err) {
      console.error('fallback thumbnail error', err);
    } finally {
      setHasTriedFallback(true);
      setIsFetchingFallback(false);
    }
  }, [article.url, hasTriedFallback, isFetchingFallback, article.id]);

  useEffect(() => {
    if (isPlaceholderThumbnail(article.thumbnail)) {
      fetchFallbackImage();
    }
  }, [article.thumbnail, fetchFallbackImage]);

  const checkBookmark = async () => {
    if (!user) return;

    const { data } = await supabase
      .from('bookmarks')
      .select('id')
      .eq('user_id', user.id)
      .eq('article_id', article.id)
      .maybeSingle();

    setIsBookmarked(!!data);
  };

  const toggleBookmark = async () => {
    if (!user) {
      toast({
        title: '로그인 필요',
        description: '북마크를 사용하려면 로그인해주세요.',
      });
      navigate('/auth');
      return;
    }

    setIsLoading(true);

    if (isBookmarked) {
      const { error } = await supabase
        .from('bookmarks')
        .delete()
        .eq('user_id', user.id)
        .eq('article_id', article.id);

      if (error) {
        toast({
          title: '오류',
          description: '북마크 삭제 실패',
          variant: 'destructive',
        });
      } else {
        setIsBookmarked(false);
      }
    } else {
      const { error } = await supabase
        .from('bookmarks')
        .insert({
          user_id: user.id,
          article_id: article.id,
        });

      if (error) {
        toast({
          title: '오류',
          description: '북마크 추가 실패',
          variant: 'destructive',
        });
      } else {
        setIsBookmarked(true);
      }
    }

    setIsLoading(false);
  };

  return (
    <Card 
      onClick={() => navigate(`/article/${article.id}`)}
      className="h-full flex flex-col transition-all duration-300 border border-white/20 bg-transparent text-white/90 overflow-hidden group cursor-pointer hover:border-primary/60"
    >
      <div className="relative w-full aspect-video overflow-hidden bg-white/10">
        {resolvedThumbnail ? (
          <img
            src={resolvedThumbnail}
            alt={article.title}
            className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500 ease-out"
            loading="lazy"
            onError={() => {
              setResolvedThumbnail(null);
              fetchFallbackImage(true);
            }}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
            <svg className="w-16 h-16 text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
            </svg>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#1b120c] via-transparent to-transparent opacity-80" />
      </div>
      
      <CardHeader className="flex-1 pb-4 pt-6 px-6 space-y-5 text-white">
        <div className="flex items-start justify-between gap-3">
          <IdeologyBadge ideology={article.ideology} score={article.score} />
          <div className="flex flex-col items-end gap-1">
            <Badge variant="secondary" className="text-xs font-semibold bg-white/15 text-white">
              {article.topic}
            </Badge>
            <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-[0.3em] ${getBiasBadgeClass(article.bias)}`}>
              {formatBiasLabel(article.bias)}
            </span>
          </div>
        </div>
        
        {/* 기사별 진보/보수 성향 바 */}
        <div className="space-y-2">
          <div className="relative h-3 bg-white/15 rounded-full overflow-hidden flex shadow-inner">
            <div 
              className="bg-gradient-to-r from-ideology-left to-ideology-left/80 h-full transition-all duration-500"
              style={{ width: `${Math.max(0, 50 - (article.score * 10))}%` }}
            />
            <div 
              className="bg-gradient-to-l from-ideology-right to-ideology-right/80 h-full transition-all duration-500"
              style={{ width: `${Math.max(0, 50 + (article.score * 10))}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-medium text-white/70">
            <span>진보</span>
            <span className="font-bold text-white">
              {article.score > 0 ? `보수 ${article.score}` : article.score < 0 ? `진보 ${Math.abs(article.score)}` : '중도'}
            </span>
            <span>보수</span>
          </div>
        </div>
        
        <h3 className="font-display font-bold text-lg md:text-xl leading-snug line-clamp-2 text-white group-hover:text-primary transition-colors duration-300 tracking-tight">
          {article.title}
        </h3>
        
        <p className="text-base text-white/75 line-clamp-3 leading-relaxed mt-3">
          {article.lead}
        </p>
      </CardHeader>

      <CardContent className="pt-0 pb-4 px-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-white/70 font-medium">
            <Clock className="h-3.5 w-3.5" />
            <time dateTime={article.publishedAt}>
              {format(publishedDate, "M월 d일", { locale: ko })}
            </time>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              toggleBookmark();
            }}
            disabled={isLoading}
            className="h-8 w-8 p-0 hover:bg-primary/10 transition-colors"
          >
            {isBookmarked ? (
              <BookmarkCheck className="h-4 w-4 text-primary" />
            ) : (
              <Bookmark className="h-4 w-4 text-white/70 hover:text-primary transition-colors" />
            )}
          </Button>
        </div>
      </CardContent>

      <CardFooter className="pt-3 pb-4 px-6 border-t border-white/20 bg-transparent flex-col gap-3 text-white/80">
        <div className="w-full space-y-2">
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-2 text-xs font-semibold text-white/80 hover:text-primary justify-between group/link transition-colors duration-300"
          >
            <span>{source?.name}</span>
            <ExternalLink className="h-3.5 w-3.5 group-hover/link:translate-x-1 group-hover/link:-translate-y-1 transition-transform duration-300" />
          </a>
          
          <div onClick={(e) => e.stopPropagation()}>
            <SourceCredibility sourceId={article.sourceId} compact />
          </div>
        </div>
        
        <div className="w-full flex justify-between items-center pt-2 border-t border-white/20">
          <div onClick={(e) => e.stopPropagation()}>
            <ArticleFeedback 
              articleId={article.id} 
              currentIdeology={article.ideology}
              currentScore={article.score}
            />
          </div>
          {article.aiAnalyzed && (
            <Badge variant="secondary" className="text-[10px] px-2 py-0.5 bg-white/15 text-white">
              AI 분석
            </Badge>
          )}
        </div>
      </CardFooter>
    </Card>
  );
};
