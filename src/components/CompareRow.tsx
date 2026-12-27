import { Article } from "@/types/news";
import { ArticleCard } from "@/components/ArticleCard";

interface CompareRowProps {
  keyword: string;
  leftArticles: Article[];
  centerArticles?: Article[];
  rightArticles: Article[];
}

export const CompareRow = ({ keyword, leftArticles, centerArticles, rightArticles }: CompareRowProps) => {
  const totalArticles = leftArticles.length + (centerArticles?.length || 0) + rightArticles.length;
  const leftPercent = (leftArticles.length / totalArticles) * 100;
  const centerPercent = ((centerArticles?.length || 0) / totalArticles) * 100;
  const rightPercent = (rightArticles.length / totalArticles) * 100;

  return (
    <section className="space-y-8 border-t border-border/40 pt-12 first:border-t-0 first:pt-0">
      <div className="space-y-5">
        <h2 className="text-3xl md:text-4xl font-display font-bold text-foreground tracking-tight">
          {keyword}
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="space-y-5">
          <div className="flex items-center gap-3 pb-3 border-b-2 border-ideology-left/40">
            <div className="h-2 w-2 bg-ideology-left rounded-full shadow-lg shadow-ideology-left/50"></div>
            <h3 className="font-display text-base font-bold text-foreground">진보 ({leftArticles.length})</h3>
          </div>
          {leftArticles.slice(0, 5).map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>

        {centerArticles && centerArticles.length > 0 && (
          <div className="space-y-5">
            <div className="flex items-center gap-3 pb-3 border-b-2 border-ideology-center/40">
              <div className="h-2 w-2 bg-ideology-center rounded-full shadow-lg shadow-ideology-center/50"></div>
              <h3 className="font-display text-base font-bold text-foreground">중도 ({centerArticles?.length})</h3>
            </div>
            {centerArticles.slice(0, 5).map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        )}

        <div className="space-y-5">
          <div className="flex items-center gap-3 pb-3 border-b-2 border-ideology-right/40">
            <div className="h-2 w-2 bg-ideology-right rounded-full shadow-lg shadow-ideology-right/50"></div>
            <h3 className="font-display text-base font-bold text-foreground">보수 ({rightArticles.length})</h3>
          </div>
          {rightArticles.slice(0, 5).map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>
      </div>
    </section>
  );
};
