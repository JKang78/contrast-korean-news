ALTER TABLE public.articles
ADD COLUMN IF NOT EXISTS a_side_summary TEXT,
ADD COLUMN IF NOT EXISTS b_side_summary TEXT;
