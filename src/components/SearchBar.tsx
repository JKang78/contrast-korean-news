import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TOPICS, IDEOLOGIES } from "@/lib/constants";
import { Topic, Ideology } from "@/types/news";

interface SearchBarProps {
  onSearch: (query: string, topic?: Topic, ideology?: Ideology) => void;
}

export const SearchBar = ({ onSearch }: SearchBarProps) => {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<Topic | undefined>();
  const [ideology, setIdeology] = useState<Ideology | undefined>();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(query, topic, ideology);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="키워드로 검색..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button type="submit">검색</Button>
      </div>

      <div className="flex gap-2 flex-wrap">
        <Select value={topic} onValueChange={(v) => setTopic(v === "all" ? undefined : (v as Topic))}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="주제 선택" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체 주제</SelectItem>
            {TOPICS.map((t) => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={ideology} onValueChange={(v) => setIdeology(v === "all" ? undefined : (v as Ideology))}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="성향 선택" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체 성향</SelectItem>
            {IDEOLOGIES.map((i) => (
              <SelectItem key={i} value={i}>
                {i === "LEFT" ? "진보" : i === "CENTER" ? "중도" : "보수"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {(query || topic || ideology) && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setQuery("");
              setTopic(undefined);
              setIdeology(undefined);
              onSearch("", undefined, undefined);
            }}
          >
            초기화
          </Button>
        )}
      </div>
    </form>
  );
};
