import { Badge } from "@/components/ui/badge";
import { TrendingUp } from "lucide-react";

interface TrendingChipsProps {
  keywords: string[];
  onSelect?: (keyword: string) => void;
}

export const TrendingChips = ({ keywords, onSelect }: TrendingChipsProps) => {
  return (
    <div className="flex items-center gap-3 overflow-x-auto whitespace-nowrap py-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
      <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.35em] text-muted-foreground shrink-0">
        <TrendingUp className="h-4 w-4" />
        <span>트렌딩</span>
      </div>
      <div className="flex items-center gap-2">
        {keywords.map((keyword) => (
          <Badge
            key={keyword}
            variant="secondary"
            className="cursor-pointer rounded-full bg-secondary/70 px-3 py-1 text-xs font-medium text-secondary-foreground transition-colors hover:bg-primary/10 hover:text-primary"
            onClick={() => onSelect?.(keyword)}
          >
            {keyword}
          </Badge>
        ))}
      </div>
    </div>
  );
};
