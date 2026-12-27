import { cn } from "@/lib/utils";

interface CoverageStats {
  left: number;
  center: number;
  right: number;
  total?: number;
}

interface CoverageMeterProps {
  stats: CoverageStats;
  className?: string;
  compact?: boolean;
}

const formatPercent = (value: number, total: number) => {
  if (!total) return 0;
  return Math.round((value / total) * 100);
};

export const CoverageMeter = ({ stats, className, compact = false }: CoverageMeterProps) => {
  const total = stats.total || stats.left + stats.center + stats.right || 1;
  const leftPercent = formatPercent(stats.left, total);
  const centerPercent = formatPercent(stats.center, total);
  const rightPercent = formatPercent(stats.right, total);

  const segments = [
    { width: leftPercent, className: "bg-ideology-left" },
    { width: centerPercent, className: "bg-ideology-center" },
    { width: rightPercent, className: "bg-ideology-right" },
  ].filter((segment) => segment.width > 0);

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
        <span>Left</span>
        <span>Center</span>
        <span>Right</span>
      </div>

      <div className="flex h-2.5 overflow-hidden rounded-full bg-muted">
        {segments.map((segment, index) => (
          <div
            key={index}
            className={cn("h-full transition-all duration-500", segment.className)}
            style={{ width: `${segment.width}%` }}
          />
        ))}
      </div>

      {!compact && (
        <div className="flex items-center justify-between text-[12px] text-muted-foreground">
          <span className="font-semibold text-ideology-left">{leftPercent}%</span>
          <span className="font-semibold text-ideology-center">{centerPercent}%</span>
          <span className="font-semibold text-ideology-right">{rightPercent}%</span>
        </div>
      )}
    </div>
  );
};
