import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Topic, Ideology } from "@/types/news";
import { Filter, GitCompareArrows, Eye, Sparkles } from "lucide-react";

export interface GroundPreset {
  id: string;
  label: string;
  description: string;
  search?: string;
  topic?: Topic;
  ideology?: Ideology;
}

interface GroundFiltersProps {
  currentPreset?: string;
  onPresetSelect: (preset: GroundPreset) => void;
}

const PRESETS: GroundPreset[] = [
  {
    id: "balanced",
    label: "균형 보기",
    description: "좌·우 관점을 모두 확인",
  },
  {
    id: "progressive",
    label: "진보 중심",
    description: "진보 성향 기사 먼저 보기",
    ideology: "LEFT",
  },
  {
    id: "conservative",
    label: "보수 중심",
    description: "보수 성향 기사 먼저 보기",
    ideology: "RIGHT",
  },
  {
    id: "blindspot",
    label: "Blindspot",
    description: "좌·우 격차 큰 키워드",
    search: "blindspot",
  },
];

const presetIcon = (id: string) => {
  switch (id) {
    case "balanced":
      return <GitCompareArrows className="h-4 w-4" />;
    case "progressive":
      return <Sparkles className="h-4 w-4 text-ideology-left" />;
    case "conservative":
      return <Sparkles className="h-4 w-4 text-ideology-right" />;
    case "blindspot":
      return <Eye className="h-4 w-4" />;
    default:
      return <Filter className="h-4 w-4" />;
  }
};

export const GroundFilters = ({ currentPreset, onPresetSelect }: GroundFiltersProps) => {
  return (
    <div className="rounded-3xl border border-border/60 bg-background/80 p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.35em] text-muted-foreground">
            Ground News Presets
          </p>
          <p className="text-sm text-muted-foreground">
            한국 이슈에 맞춘 빠른 관점 필터
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {PRESETS.map((preset) => {
          const active = currentPreset === preset.id;
          return (
            <Button
              key={preset.id}
              variant={active ? "default" : "outline"}
              className={cn(
                "h-auto justify-start rounded-2xl border border-border/60 px-4 py-3 text-left font-normal",
                active && "border-primary shadow-lg"
              )}
              onClick={() => onPresetSelect(preset)}
            >
              <div className="flex items-start gap-3">
                <span className="rounded-full bg-secondary/60 p-2">
                  {presetIcon(preset.id)}
                </span>
                <div>
                  <p className="text-sm font-semibold">{preset.label}</p>
                  <p className="text-xs text-muted-foreground">{preset.description}</p>
                </div>
              </div>
            </Button>
          );
        })}
      </div>
    </div>
  );
};
