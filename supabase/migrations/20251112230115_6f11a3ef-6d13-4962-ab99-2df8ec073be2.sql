-- Create article_feedback table for user feedback
CREATE TABLE IF NOT EXISTS public.article_feedback (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  article_id TEXT NOT NULL,
  user_comment TEXT,
  suggested_ideology TEXT,
  suggested_score INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.article_feedback ENABLE ROW LEVEL SECURITY;

-- Create policy to allow anyone to insert feedback (public feedback)
CREATE POLICY "Anyone can submit feedback"
ON public.article_feedback
FOR INSERT
WITH CHECK (true);

-- Create policy to allow anyone to view feedback
CREATE POLICY "Anyone can view feedback"
ON public.article_feedback
FOR SELECT
USING (true);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_article_feedback_article_id ON public.article_feedback(article_id);
CREATE INDEX IF NOT EXISTS idx_article_feedback_created_at ON public.article_feedback(created_at DESC);