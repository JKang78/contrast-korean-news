-- 언론사 메타데이터 테이블 (없으면 생성)
CREATE TABLE IF NOT EXISTS public.news_sources (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  ideology TEXT NOT NULL,
  score INTEGER NOT NULL,
  country TEXT NOT NULL,
  factuality_score INTEGER CHECK (factuality_score >= 0 AND factuality_score <= 100),
  credibility_rating TEXT CHECK (credibility_rating IN ('high', 'medium', 'low', 'mixed')),
  owner_name TEXT,
  owner_type TEXT CHECK (owner_type IN ('individual', 'corporation', 'government', 'foundation', 'cooperative')),
  political_affiliation TEXT,
  funding_sources TEXT[],
  coverage_focus TEXT[],
  fact_check_record JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 사용자 읽기 기록 테이블
CREATE TABLE IF NOT EXISTS public.user_reading_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  article_id UUID NOT NULL,
  source_ideology TEXT NOT NULL,
  source_score INTEGER NOT NULL,
  topic TEXT,
  read_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  reading_duration_seconds INTEGER,
  completed BOOLEAN DEFAULT false
);

-- 사용자 필터 설정 테이블
CREATE TABLE IF NOT EXISTS public.user_filter_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  hide_read_articles BOOLEAN DEFAULT false,
  excluded_sources TEXT[] DEFAULT '{}',
  included_sources TEXT[] DEFAULT '{}',
  min_factuality_score INTEGER,
  preferred_topics TEXT[] DEFAULT '{}',
  show_blindspot_only BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Blindspot 이슈 추적 테이블
CREATE TABLE IF NOT EXISTS public.blindspot_issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id TEXT NOT NULL,
  issue_title TEXT NOT NULL,
  missing_spectrum TEXT CHECK (missing_spectrum IN ('left', 'center', 'right')),
  left_coverage_count INTEGER DEFAULT 0,
  center_coverage_count INTEGER DEFAULT 0,
  right_coverage_count INTEGER DEFAULT 0,
  detected_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(issue_id, missing_spectrum)
);

-- RLS 활성화
ALTER TABLE public.user_reading_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_filter_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blindspot_issues ENABLE ROW LEVEL SECURITY;

-- RLS 정책 (없으면 생성)
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'user_reading_history' AND policyname = 'Users can view their own reading history') THEN
    CREATE POLICY "Users can view their own reading history"
    ON public.user_reading_history FOR SELECT
    USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'user_reading_history' AND policyname = 'Users can insert their own reading history') THEN
    CREATE POLICY "Users can insert their own reading history"
    ON public.user_reading_history FOR INSERT
    WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'user_filter_preferences' AND policyname = 'Users can view their own filters') THEN
    CREATE POLICY "Users can view their own filters"
    ON public.user_filter_preferences FOR SELECT
    USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'user_filter_preferences' AND policyname = 'Users can insert their own filters') THEN
    CREATE POLICY "Users can insert their own filters"
    ON public.user_filter_preferences FOR INSERT
    WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'user_filter_preferences' AND policyname = 'Users can update their own filters') THEN
    CREATE POLICY "Users can update their own filters"
    ON public.user_filter_preferences FOR UPDATE
    USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'blindspot_issues' AND policyname = 'Anyone can read blindspot issues') THEN
    CREATE POLICY "Anyone can read blindspot issues"
    ON public.blindspot_issues FOR SELECT USING (true);
  END IF;
END $$;

-- 인덱스
CREATE INDEX IF NOT EXISTS idx_user_reading_history_user_id ON public.user_reading_history(user_id);
CREATE INDEX IF NOT EXISTS idx_user_reading_history_read_at ON public.user_reading_history(read_at);
CREATE INDEX IF NOT EXISTS idx_blindspot_issues_issue_id ON public.blindspot_issues(issue_id);
CREATE INDEX IF NOT EXISTS idx_news_sources_ideology ON public.news_sources(ideology);