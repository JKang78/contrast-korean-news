-- Create table for tracking user keyword searches
CREATE TABLE IF NOT EXISTS public.user_search_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  keyword TEXT NOT NULL,
  user_id UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_user_search_keyword ON public.user_search_history(keyword);
CREATE INDEX IF NOT EXISTS idx_user_search_created_at ON public.user_search_history(created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.user_search_history ENABLE ROW LEVEL SECURITY;

-- Create policy to allow anyone to insert (for tracking)
CREATE POLICY "Anyone can track searches"
ON public.user_search_history
FOR INSERT
WITH CHECK (true);

-- Create policy to allow viewing aggregated data
CREATE POLICY "Anyone can view search history"
ON public.user_search_history
FOR SELECT
USING (true);

-- Create table for article view tracking
CREATE TABLE IF NOT EXISTS public.article_views (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  article_id UUID NOT NULL,
  user_id UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_article_views_article_id ON public.article_views(article_id);
CREATE INDEX IF NOT EXISTS idx_article_views_created_at ON public.article_views(created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.article_views ENABLE ROW LEVEL SECURITY;

-- Create policy to allow anyone to insert
CREATE POLICY "Anyone can track views"
ON public.article_views
FOR INSERT
WITH CHECK (true);

-- Create policy to allow viewing data
CREATE POLICY "Anyone can view article views"
ON public.article_views
FOR SELECT
USING (true);

-- Create table for external trending keywords (Naver, Google)
CREATE TABLE IF NOT EXISTS public.trending_keywords_external (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  keyword TEXT NOT NULL,
  source TEXT NOT NULL, -- 'naver' or 'google'
  rank INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_trending_external_source ON public.trending_keywords_external(source);
CREATE INDEX IF NOT EXISTS idx_trending_external_created_at ON public.trending_keywords_external(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trending_external_keyword ON public.trending_keywords_external(keyword);

-- Enable Row Level Security
ALTER TABLE public.trending_keywords_external ENABLE ROW LEVEL SECURITY;

-- Create policy to allow reading
CREATE POLICY "Anyone can view trending keywords"
ON public.trending_keywords_external
FOR SELECT
USING (true);