# Contrast News · Korean news comparison

A Korean news reader that collects RSS feeds and groups related stories so readers can compare how outlets frame the same event. The frontend uses React and TypeScript. Supabase stores articles and runs the collection jobs.

## Start locally

Use Node.js 22 and npm. Copy the example configuration and supply your own Supabase URL and public client key in `.env.local`.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Run `npm run build` for a production build. The [database migrations](supabase/migrations) and [Edge Functions](supabase/functions) require a separate Supabase project. The source contains no production credentials. Configure authenticated access and review the function settings before exposing any deployment.

See the [RSS collection guide](COLLECT_RSS_GUIDE.md) for the ingestion workflow.

## Supabase setup

This project relies on Supabase for authentication, the Postgres database, and several Edge Functions. Follow the steps below to connect your own Supabase project.

### 1. Configure environment variables

Create a local environment file for the browser variables. Set server-side credentials in your Edge Function secrets. Keep real keys out of source control.

| Variable | Description |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL used by the Vite client. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public anon key used in the browser. |
| `SUPABASE_URL` | Same Supabase project URL used by Edge Functions. |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key for server-side tasks (keep private). |
| `OPENAI_API_KEY` | Optional — enables AI analysis inside Edge Functions. |
| `LOVABLE_API_KEY` | Optional — enables Lovable AI grouping. |
| `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET` | Optional — enables the Naver trending collector. |

### 2. Link the Supabase project

Install the [Supabase CLI](https://supabase.com/docs/guides/cli) and link this repository to your project:

```sh
supabase login
supabase link --project-ref your-project-ref
```

Replace `your-project-ref` with your own project reference. The local configuration uses a development identifier.

### 3. Apply the database schema

Run the stored migrations to create all required tables and policies:

```sh
supabase db push
```

Whenever you update the schema, regenerate the local TypeScript helpers:

```sh
supabase gen types typescript --linked --schema public > src/integrations/supabase/types.ts
```

### 4. Deploy Edge Functions

Each Edge Function is configured to skip JWT verification in `supabase/config.toml`. Deploy them to your Supabase project as needed:

```sh
supabase functions deploy collect-rss
supabase functions deploy collect-trending
supabase functions deploy collect-naver-trending
supabase functions deploy suggest-keywords
```

You can invoke them locally during development with `supabase functions serve <function-name>`.



## Utility scripts

Provide `SUPABASE_URL` and `SUPABASE_ANON_KEY` in your terminal environment to use `node check-articles.js` or `bash invoke-collect-rss.sh`. The latter invokes your RSS collector and may write articles. Use a development project for tests.
