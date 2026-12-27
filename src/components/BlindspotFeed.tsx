import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, TrendingUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";

interface BlindspotIssue {
  id: string;
  issue_id: string;
  issue_title: string;
  missing_spectrum: 'left' | 'center' | 'right';
  left_coverage_count: number;
  center_coverage_count: number;
  right_coverage_count: number;
}

export const BlindspotFeed = () => {
  const [blindspots, setBlindspots] = useState<BlindspotIssue[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBlindspots();
  }, []);

  const fetchBlindspots = async () => {
    const { data, error } = await supabase
      .from('blindspot_issues')
      .select('*')
      .order('detected_at', { ascending: false })
      .limit(10);

    if (!error && data) {
      setBlindspots(data as BlindspotIssue[]);
    }
    setLoading(false);
  };

  const getSpectrumColor = (spectrum: string) => {
    switch (spectrum) {
      case 'left': return 'bg-ideology-left';
      case 'center': return 'bg-ideology-center';
      case 'right': return 'bg-ideology-right';
      default: return 'bg-muted';
    }
  };

  const getSpectrumLabel = (spectrum: string) => {
    switch (spectrum) {
      case 'left': return '진보';
      case 'center': return '중도';
      case 'right': return '보수';
      default: return '';
    }
  };

  if (loading || blindspots.length === 0) {
    return null;
  }

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-2">
          <AlertCircle className="h-5 w-5 text-amber-400" />
          <CardTitle className="text-xl font-display font-bold text-foreground">
            Blindspot 이슈
          </CardTitle>
        </div>
        <CardDescription className="text-sm">
          특정 성향 언론에서 거의 보도되지 않은 이슈
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-2">
        <div className="space-y-3">
          {blindspots.map((blindspot) => (
            <Link
              key={blindspot.id}
              to={`/keyword/${encodeURIComponent(blindspot.issue_title)}`}
              className="block group"
            >
              <div className="p-3 rounded-lg border border-border hover:border-amber-400/50 hover:bg-accent/50 transition-all duration-200">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h4 className="font-bold text-sm text-foreground group-hover:text-amber-400 transition-colors line-clamp-2 flex-1">
                    {blindspot.issue_title}
                  </h4>
                  <Badge variant="outline" className={`text-[10px] font-semibold shrink-0 ${getSpectrumColor(blindspot.missing_spectrum)} text-white border-0`}>
                    {getSpectrumLabel(blindspot.missing_spectrum)} 미보도
                  </Badge>
                </div>

                <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-ideology-left" />
                    <span>좌 {blindspot.left_coverage_count}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-ideology-center" />
                    <span>중 {blindspot.center_coverage_count}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-ideology-right" />
                    <span>우 {blindspot.right_coverage_count}</span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
