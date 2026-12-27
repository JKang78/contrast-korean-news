import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

const supabase = SUPABASE_URL && SERVICE_ROLE_KEY
  ? createClient(SUPABASE_URL, SERVICE_ROLE_KEY)
  : null;

export async function cleanupOldArticles(days = 14) {
  if (!supabase) {
    console.warn('[cleanup] Supabase client not configured');
    return { deleted: 0 };
  }

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);

  const { data, error } = await supabase
    .from('articles')
    .delete()
    .lt('published_at', cutoff.toISOString())
    .select('id');

  if (error) {
    console.error('[cleanup] Failed to delete old articles:', error);
    return { deleted: 0, error };
  }

  const deleted = data?.length ?? 0;
  console.log(`[cleanup] Deleted ${deleted} articles older than ${cutoff.toISOString()}`);
  return { deleted };
}
