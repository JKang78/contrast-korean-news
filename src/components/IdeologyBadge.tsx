import { Badge } from "@/components/ui/badge";
import { Ideology, Score } from "@/types/news";
import { cn } from "@/lib/utils";

interface IdeologyBadgeProps {
  ideology: Ideology;
  score: Score;
  showScore?: boolean;
  className?: string;
}

const getIdeologyLabel = (ideology: Ideology): string => {
  const labels: Record<Ideology, string> = {
    LEFT: "진보",
    CENTER_LEFT: "중도진보",
    CENTER: "중도",
    CENTER_RIGHT: "중도보수",
    RIGHT: "보수",
  };
  return labels[ideology];
};

const getIdeologyColor = (ideology: Ideology): string => {
  const colors: Record<Ideology, string> = {
    LEFT: "bg-ideology-left-soft text-ideology-left border-ideology-left/30",
    CENTER_LEFT: "bg-ideology-center-soft text-ideology-center border-ideology-center/30",
    CENTER: "bg-ideology-center-soft text-ideology-center border-ideology-center/30",
    CENTER_RIGHT: "bg-ideology-center-soft text-ideology-center border-ideology-center/30",
    RIGHT: "bg-ideology-right-soft text-ideology-right border-ideology-right/30",
  };
  return colors[ideology];
};

export const IdeologyBadge = ({ ideology, score, showScore = true, className }: IdeologyBadgeProps) => {
  return (
    <Badge
      variant="outline"
      className={cn(
        "font-semibold text-xs",
        getIdeologyColor(ideology),
        className
      )}
    >
      {getIdeologyLabel(ideology)}
      {showScore && <span className="ml-1 opacity-75">{score}</span>}
    </Badge>
  );
};
