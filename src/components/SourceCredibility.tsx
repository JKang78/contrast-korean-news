import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, Info, Building2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface SourceMetadata {
  factuality_score: number | null;
  credibility_rating: string | null;
  owner_name: string | null;
  owner_type: string | null;
  political_affiliation: string | null;
}

interface SourceCredibilityProps {
  sourceId: string;
  compact?: boolean;
}

export const SourceCredibility = ({ sourceId, compact = false }: SourceCredibilityProps) => {
  const [metadata, setMetadata] = useState<SourceMetadata | null>(null);

  useEffect(() => {
    fetchSourceMetadata();
  }, [sourceId]);

  const fetchSourceMetadata = async () => {
    const { data } = await supabase
      .from('news_sources')
      .select('factuality_score, credibility_rating, owner_name, owner_type, political_affiliation')
      .eq('id', sourceId)
      .single();

    if (data) {
      setMetadata(data);
    }
  };

  if (!metadata) return null;

  const getCredibilityColor = (rating: string | null) => {
    switch (rating) {
      case 'high': return 'bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20';
      case 'medium': return 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20';
      case 'low': return 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20';
      case 'mixed': return 'bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20';
      default: return 'bg-muted text-muted-foreground border-border';
    }
  };

  const getCredibilityLabel = (rating: string | null) => {
    switch (rating) {
      case 'high': return '높음';
      case 'medium': return '중간';
      case 'low': return '낮음';
      case 'mixed': return '혼재';
      default: return '미분류';
    }
  };

  const getOwnerTypeLabel = (type: string | null) => {
    switch (type) {
      case 'individual': return '개인';
      case 'corporation': return '기업';
      case 'government': return '정부';
      case 'foundation': return '재단';
      case 'cooperative': return '협동조합';
      default: return '기타';
    }
  };

  if (compact) {
    return (
      <div className="flex items-center gap-1.5">
        {metadata.factuality_score !== null && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Badge variant="outline" className="text-[10px] gap-1 px-1.5 py-0">
                  <ShieldCheck className="h-2.5 w-2.5" />
                  {metadata.factuality_score}
                </Badge>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">사실성 점수: {metadata.factuality_score}/100</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
        
        {metadata.credibility_rating && (
          <Badge 
            variant="outline" 
            className={`text-[10px] px-1.5 py-0 ${getCredibilityColor(metadata.credibility_rating)}`}
          >
            {getCredibilityLabel(metadata.credibility_rating)}
          </Badge>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {metadata.factuality_score !== null && (
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-muted-foreground" />
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">사실성</span>
              <span className="text-xs font-bold">{metadata.factuality_score}/100</span>
            </div>
            <div className="h-1.5 bg-muted rounded-full overflow-hidden mt-1">
              <div 
                className="h-full bg-primary transition-all" 
                style={{ width: `${metadata.factuality_score}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {metadata.credibility_rating && (
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 text-muted-foreground" />
          <div className="flex-1">
            <span className="text-xs font-medium">신뢰도: </span>
            <Badge 
              variant="outline" 
              className={`text-[10px] ml-1 ${getCredibilityColor(metadata.credibility_rating)}`}
            >
              {getCredibilityLabel(metadata.credibility_rating)}
            </Badge>
          </div>
        </div>
      )}

      {metadata.owner_name && (
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-muted-foreground" />
          <div className="flex-1 text-xs">
            <span className="font-medium">소유: </span>
            <span className="text-muted-foreground">
              {metadata.owner_name}
              {metadata.owner_type && ` (${getOwnerTypeLabel(metadata.owner_type)})`}
            </span>
          </div>
        </div>
      )}

      {metadata.political_affiliation && (
        <div className="text-xs text-muted-foreground pl-6">
          정치 성향: {metadata.political_affiliation}
        </div>
      )}
    </div>
  );
};