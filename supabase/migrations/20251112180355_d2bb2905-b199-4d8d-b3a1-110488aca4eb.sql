-- Create user_keywords table for storing user's favorite keywords
CREATE TABLE public.user_keywords (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  keyword TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, keyword)
);

-- Enable RLS
ALTER TABLE public.user_keywords ENABLE ROW LEVEL SECURITY;

-- Create policies for user_keywords
CREATE POLICY "Users can view their own keywords"
ON public.user_keywords
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own keywords"
ON public.user_keywords
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own keywords"
ON public.user_keywords
FOR DELETE
USING (auth.uid() = user_id);

-- Create index for better performance
CREATE INDEX idx_user_keywords_user_id ON public.user_keywords(user_id);