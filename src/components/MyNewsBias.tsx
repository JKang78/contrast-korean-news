import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Activity, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface BiasStats {
  leftCount: number;
  centerCount: number;
  rightCount: number;
  totalReads: number;
  avgScore: number;
}

export const MyNewsBias = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<BiasStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchBiasStats();
    } else {
      setLoading(false);
    }
  }, [user]);

  const fetchBiasStats = async () => {
    if (!user) return;

    // 최근 30일 읽기 기록
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const { data, error } = await supabase
      .from('user_reading_history')
      .select('source_ideology, source_score')
      .eq('user_id', user.id)
      .gte('read_at', thirtyDaysAgo.toISOString());

    if (!error && data) {
      const leftCount = data.filter(r => r.source_ideology === 'LEFT' || r.source_ideology === 'CENTER_LEFT').length;
      const centerCount = data.filter(r => r.source_ideology === 'CENTER').length;
      const rightCount = data.filter(r => r.source_ideology === 'RIGHT' || r.source_ideology === 'CENTER_RIGHT').length;
      const totalReads = data.length;
      const avgScore = totalReads > 0 ? data.reduce((sum, r) => sum + r.source_score, 0) / totalReads : 5;

      setStats({
        leftCount,
        centerCount,
        rightCount,
        totalReads,
        avgScore
      });
    }
    setLoading(false);
  };

  if (!user || loading || !stats || stats.totalReads === 0) {
    return null;
  }

  const leftPercent = (stats.leftCount / stats.totalReads) * 100;
  const centerPercent = (stats.centerCount / stats.totalReads) * 100;
  const rightPercent = (stats.rightCount / stats.totalReads) * 100;

  const getBiasIndicator = () => {
    if (stats.avgScore < 4) return { icon: TrendingDown, text: '진보 성향', color: 'text-ideology-left' };
    if (stats.avgScore > 6) return { icon: TrendingUp, text: '보수 성향', color: 'text-ideology-right' };
    return { icon: Minus, text: '균형 잡힌 성향', color: 'text-ideology-center' };
  };

  const indicator = getBiasIndicator();

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          <CardTitle className="text-xl font-display font-bold text-foreground">
            나의 뉴스 편향
          </CardTitle>
        </div>
        <CardDescription className="text-sm">
          최근 30일 읽기 패턴 분석 ({stats.totalReads}개 기사)
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-2 space-y-4">
        <div className="flex items-center gap-3">
          <indicator.icon className={`h-5 w-5 ${indicator.color}`} />
          <div>
            <div className="text-sm font-semibold text-foreground">{indicator.text}</div>
            <div className="text-xs text-muted-foreground">평균 성향 점수: {stats.avgScore.toFixed(1)}/9</div>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-medium text-foreground">진보</span>
              <span className="text-xs text-muted-foreground">{leftPercent.toFixed(0)}%</span>
            </div>
            <Progress value={leftPercent} className="h-2 bg-muted">
              <div className="h-full bg-ideology-left transition-all" style={{ width: `${leftPercent}%` }} />
            </Progress>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-medium text-foreground">중도</span>
              <span className="text-xs text-muted-foreground">{centerPercent.toFixed(0)}%</span>
            </div>
            <Progress value={centerPercent} className="h-2 bg-muted">
              <div className="h-full bg-ideology-center transition-all" style={{ width: `${centerPercent}%` }} />
            </Progress>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-medium text-foreground">보수</span>
              <span className="text-xs text-muted-foreground">{rightPercent.toFixed(0)}%</span>
            </div>
            <Progress value={rightPercent} className="h-2 bg-muted">
              <div className="h-full bg-ideology-right transition-all" style={{ width: `${rightPercent}%` }} />
            </Progress>
          </div>
        </div>

        <div className="pt-2 border-t border-border">
          <p className="text-xs text-muted-foreground">
            💡 균형잡힌 뉴스 소비를 위해 다양한 관점의 기사를 읽어보세요
          </p>
        </div>
      </CardContent>
    </Card>
  );
};