# Collect-RSS Function Invocation Guide

## What Happened

You successfully invoked the `collect-rss` Edge Function, but it hit Supabase's 600-second timeout limit. This is because:

1. The function needs to fetch from **60+ RSS feeds**
2. For each article, it runs **AI analysis** (using OpenAI)
3. It then attempts to **group articles by issue** using Lovable AI
4. All of this takes longer than Supabase's default timeout

## Current Status

The function **is deployed and working**, but the processing time is too long for a synchronous HTTP call.

## How to Monitor Progress

### Option 1: Check Supabase Dashboard Logs
1. Go to: [Supabase Dashboard](https://app.supabase.com/project/your-project-ref)
2. Navigate to: **Functions** → **collect-rss**
3. Click on the **Logs** tab to see real-time execution
4. Look for debug messages showing which sources are being processed

### Option 2: Query the Articles Table
Run this periodically to see if new articles have been added:

```bash
curl -s 'https://your-project-ref.supabase.co/rest/v1/articles?select=id&limit=1' \
  -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY" \
  -H "apikey: YOUR_ANON_KEY"
```

Or check your database directly.

## Invocation Method

The function was invoked with:

```bash
curl -X POST \
  'https://your-project-ref.supabase.co/functions/v1/collect-rss' \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_SUPABASE_SERVICE_ROLE_KEY" \
  -d '{}'
```

## Recommendations for Future

To avoid timeouts, consider:

1. **Reduce AI analysis scope**: Currently analyzing all 150 items from each source
2. **Queue articles for background processing**: Split into multiple function calls
3. **Disable AI grouping temporarily**: Comment out the `groupArticlesByIssue()` call while testing
4. **Use scheduled functions**: Set up cron to run collection at regular intervals (won't have timeout limits)

## Check the Logs

To view the function logs in the Supabase dashboard:

1. [Go to your project](https://app.supabase.com/project/your-project-ref/functions)
2. Click on **collect-rss**
3. View the **Logs** tab to see what's happening

The logs will show:
- Which sources are being processed
- How many articles from each source
- Any errors from AI API calls
- Final article count saved to DB

---

**Project Details:**
- Project ID: `your-project-ref`
- Function: `collect-rss` (Version 3)
- Deploy time: 2025-11-13 05:54:00 UTC
