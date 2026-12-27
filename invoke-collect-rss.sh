#!/usr/bin/env bash
set -eu
SUPABASE_URL="${SUPABASE_URL:-${VITE_SUPABASE_URL:-}}"
SUPABASE_ANON_KEY="${SUPABASE_ANON_KEY:-${VITE_SUPABASE_PUBLISHABLE_KEY:-}}"
: "${SUPABASE_URL:?Set the Supabase URL}"
: "${SUPABASE_ANON_KEY:?Set the Supabase client key}"

# Test collect-rss function with output capture
echo "Invoking collect-rss function..."
echo ""

RESPONSE=$(curl -s -m 120 -X POST \
  "${SUPABASE_URL}/functions/v1/collect-rss" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${SUPABASE_ANON_KEY}" \
  -d '{}' \
  -w "\nStatus: %{http_code}\n")

echo "Response:"
echo "$RESPONSE"
echo ""
echo "Checking articles table..."
curl -s "${SUPABASE_URL}/rest/v1/articles?select=count()" \
  -H "Authorization: Bearer ${SUPABASE_ANON_KEY}" \
  -H "apikey: ${SUPABASE_ANON_KEY}"
