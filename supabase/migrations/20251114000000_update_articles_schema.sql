-- Update articles table to support full ideology spectrum and new fields
ALTER TABLE public.articles 
DROP CONSTRAINT IF EXISTS articles_ideology_check;

ALTER TABLE public.articles 
ADD CONSTRAINT articles_ideology_check 
CHECK (ideology IN ('LEFT', 'CENTER_LEFT', 'CENTER', 'CENTER_RIGHT', 'RIGHT'));

-- Add new columns if they don't exist
ALTER TABLE public.articles
ADD COLUMN IF NOT EXISTS issue_id TEXT,
ADD COLUMN IF NOT EXISTS issue_title TEXT,
ADD COLUMN IF NOT EXISTS issue_summary TEXT;

-- Create index for issue tracking
CREATE INDEX IF NOT EXISTS idx_articles_issue_id ON public.articles(issue_id);
CREATE INDEX IF NOT EXISTS idx_articles_source_id ON public.articles(source_id);

-- Update RLS to allow service role to insert
-- (The function already has the right role, but let's make sure)
DROP POLICY IF EXISTS "Anyone can read articles" ON public.articles;

CREATE POLICY "Anyone can read articles"
  ON public.articles
  FOR SELECT
  USING (true);

-- Allow service role to insert articles
-- (This is handled at the function level, not table level)
