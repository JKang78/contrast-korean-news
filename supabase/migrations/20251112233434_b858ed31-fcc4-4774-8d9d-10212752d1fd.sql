-- Add issue tracking columns to articles table
ALTER TABLE public.articles 
ADD COLUMN IF NOT EXISTS issue_id TEXT,
ADD COLUMN IF NOT EXISTS issue_title TEXT,
ADD COLUMN IF NOT EXISTS issue_summary TEXT;

-- Create index for faster issue-based queries
CREATE INDEX IF NOT EXISTS idx_articles_issue_id ON public.articles(issue_id);

-- Create a table to track unique issues
CREATE TABLE IF NOT EXISTS public.news_issues (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  summary TEXT,
  first_detected_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  last_updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  article_count INTEGER DEFAULT 0,
  primary_topic TEXT,
  keywords TEXT[] DEFAULT '{}'
);

-- Enable RLS on news_issues
ALTER TABLE public.news_issues ENABLE ROW LEVEL SECURITY;

-- Allow public read access to issues
CREATE POLICY "Anyone can read issues"
ON public.news_issues
FOR SELECT
USING (true);