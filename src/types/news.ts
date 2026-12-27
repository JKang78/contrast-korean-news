import type { BiasBucket } from "@/lib/biasMap";

export type Ideology = 'LEFT' | 'CENTER_LEFT' | 'CENTER' | 'CENTER_RIGHT' | 'RIGHT';
export type Score = -3 | -2 | -1 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type Topic = '정치' | '경제' | '사회' | '국제' | 'IT·과학' | '문화';
export type Bias = BiasBucket;

export interface Source {
  id: string;
  name: string;
  rss: string;
  baseUrl: string;
  defaultIdeology: Ideology;
  defaultScore: Score;
  country: 'KR' | 'GLOBAL';
}

export interface Article {
  id: string;
  sourceId: string;
  title: string;
  lead: string;
  url: string;
  publishedAt: string;
  thumbnail?: string;
  topic: Topic;
  ideology: Ideology;
  score: Score;
  bias?: Bias;
  a_side_summary?: string | null;
  b_side_summary?: string | null;
  keywords: string[];
  // AI-analyzed dimensions
  aiAnalyzed?: boolean;
  governmentStance?: 'supportive' | 'critical' | 'neutral';
  factOpinionRatio?: number; // 0-100, higher means more fact-based
  // Issue grouping
  issue_id?: string;
  issue_title?: string;
  issue_summary?: string;
}

export interface TrendingTopic {
  keyword: string;
  count: number;
  articles: Article[];
}
