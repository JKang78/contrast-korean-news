-- Add bias column with default and constraint
ALTER TABLE public.articles
ADD COLUMN IF NOT EXISTS bias TEXT DEFAULT 'unknown';

ALTER TABLE public.articles
ALTER COLUMN bias SET NOT NULL;

ALTER TABLE public.articles
DROP CONSTRAINT IF EXISTS articles_bias_check;

ALTER TABLE public.articles
ADD CONSTRAINT articles_bias_check
CHECK (bias IN ('좌파', '중도좌파', '중도', '중도우파', '우파', 'unknown'));

-- Backfill historical rows based on source_id
UPDATE public.articles
SET bias = CASE
  WHEN source_id IN ('hankyoreh','khan','ohmynews','pressian','vop','nocutnews') THEN '좌파'
  WHEN source_id IN ('mbc','kbs','ytn','jtbc','newstapa') THEN '중도좌파'
  WHEN source_id IN ('hankook','seoul','newsis','yonhap','moneytoday') THEN '중도'
  WHEN source_id IN ('mk','hankyung','sbs','fnnews','asiae') THEN '중도우파'
  WHEN source_id IN ('chosun','joongang','donga','segye','munhwa','kukmin') THEN '우파'
  ELSE 'unknown'
END
WHERE bias IS NULL OR bias = 'unknown';
