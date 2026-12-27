import { Article } from "@/types/news";
import { groupArticlesByKeyword } from "@/lib/mockData";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";

interface PerspectiveStacksProps {
  articles: Article[];
  keywords: string[];
}

const getHeadline = (article?: Article) => {
  if (!article) return "관계된 기사가 없습니다";
  return article.title;
};

export const PerspectiveStacks = ({ articles, keywords }: PerspectiveStacksProps) => {
  const stacks = keywords.slice(0, 3).map((keyword) => {
    const { left, center, right } = groupArticlesByKeyword(articles, keyword);
    const total = left.length + center.length + right.length;

    return total === 0
      ? null
      : {
          keyword,
          left,
          center,
          right,
          total,
        };
  }).filter(Boolean) as {
    keyword: string;
    left: Article[];
    center: Article[];
    right: Article[];
    total: number;
  }[];

  if (stacks.length === 0) {
    return null;
  }

  return (
    <div className="rounded-[32px] border border-border/70 bg-card/80 p-6 space-y-5">
      <div>
        <p className="text-[11px] uppercase tracking-[0.35em] text-muted-foreground">
          Ground News Stack
        </p>
        <h2 className="mt-2 text-2xl font-display font-bold text-foreground">
          관점별 스택 비교
        </h2>
        <p className="text-sm text-muted-foreground">
          Ground News의 Stack 기능처럼, 키워드별 좌·우 헤드라인을 나란히 확인하세요.
        </p>
      </div>

      <div className="space-y-4">
        {stacks.map((stack) => (
          <div key={stack.keyword} className="rounded-2xl border border-border/60 p-4 bg-background/70">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link
                to={`/keyword/${encodeURIComponent(stack.keyword)}`}
                className="text-lg font-semibold text-foreground hover:text-primary transition-colors"
              >
                {stack.keyword}
              </Link>
              <Badge variant="secondary" className="text-[11px]">
                {stack.total}개 기사
              </Badge>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-ideology-left/40 bg-ideology-left-soft/20 p-3">
                <p className="text-xs uppercase tracking-[0.3em] text-ideology-left mb-1">진보</p>
                <p className="text-sm font-semibold text-foreground line-clamp-3">
                  {getHeadline(stack.left[0])}
                </p>
              </div>
              <div className="rounded-xl border border-ideology-center/40 bg-ideology-center-soft/20 p-3">
                <p className="text-xs uppercase tracking-[0.3em] text-ideology-center mb-1">중도</p>
                <p className="text-sm font-semibold text-foreground line-clamp-3">
                  {getHeadline(stack.center[0])}
                </p>
              </div>
              <div className="rounded-xl border border-ideology-right/40 bg-ideology-right-soft/20 p-3">
                <p className="text-xs uppercase tracking-[0.3em] text-ideology-right mb-1">보수</p>
                <p className="text-sm font-semibold text-foreground line-clamp-3">
                  {getHeadline(stack.right[0])}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
