import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { cleanupOldArticles } from './cleanup.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !ANON_KEY) {
  console.error('Missing Supabase environment variables for live scraper');
}

async function triggerCollectRSS(reason: string) {
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !ANON_KEY) return;
  const url = `${SUPABASE_URL}/functions/v1/collect-rss`;
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
        'apikey': ANON_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reason, timestamp: new Date().toISOString() }),
    });

    if (!response.ok) {
      const text = await response.text();
      console.error(`[live-scrape] collect-rss failed (${reason}):`, response.status, text);
      return;
    }

    const payload = await response.json().catch(() => ({}));
    console.log(`[live-scrape] collect-rss triggered (${reason}):`, payload?.message ?? 'ok');
  } catch (error) {
    console.error(`[live-scrape] collect-rss error (${reason}):`, error);
  }
}

async function runPipeline(label: string) {
  await triggerCollectRSS(label);
  await cleanupOldArticles(14);
}

Deno.cron('collect-rss-live', '*/5 * * * *', async () => {
  console.log('[live-scrape] Running scheduled refresh');
  await runPipeline('cron');
});

Deno.serve(async (req) => {
  if (req.method === 'POST') {
    await runPipeline('manual');
    return new Response(JSON.stringify({ status: 'triggered' }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ status: 'ok' }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
