# Signaldesk · Competitor Ad Intelligence

Phase 1 is a runnable Next.js App Router workspace for exploring competitor ads. The four screens use an original, bundled Roam Supply sample dataset. No credentials are required for the demo.

## Run locally

Use Node.js 22 or newer and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. To check and run the production build:

```sh
npm run typecheck
npm run build
npm start
```

## Project layout

```text
app/
  layout.tsx                 Shared shell and browser-local scan state
  page.tsx                   Scan form, history, featured creatives
  pipeline/page.tsx          Five-stage sample pipeline
  overview/page.tsx          Dashboard, filters, sort and selected ad
  globals.css                Responsive layout and Tailwind layers
components/
  shell.tsx                  Workspace navigation
  workspace.tsx              Per-run persistence and progress
  scan-workspace.tsx         Scan configuration and history
  pipeline.tsx               Progress and run details
  overview.tsx               Aggregate metrics and category buckets
  creative-card.tsx          Creative artwork and summary
  deep-dive.tsx              Fourth screen: keyboard-accessible side drawer
  ui/                        shadcn/ui Button and Radix-based Sheet
lib/
  model.ts                   Domain types, input rules and display helpers
  fixtures.ts                Example ads, analysis, sorting and metrics
  utils.ts                   Tailwind class utility
public/creatives/            Six local WebP images and two silent MP4 motion studies
supabase/migrations/
  0001_phase_one.sql         Three application tables, constraints, indexes and RLS
.env.example                 Configuration template with blank secret values
```

## Try the flow

1. Enter a brand or a Meta Ad Library / Google Ads Transparency URL. Select a country, platform and ad limit. For a library link, **Both** resolves to the source platform. Conflicting single-platform selections prompt a correction.
2. Select **Start Ad Scan**. Four timed stages lead to **Ready** in about six seconds. Progress is derived from the recorded start time and resumes after a refresh.
3. Open **Ad overview**, choose a category and sort by days active, hook score or start date. Each scan records the requested market and limit. All countries and brands use the same six illustrative ads, capped by the selected platform and limit. Reopen saved scans from history in the same browser.
4. Select a creative to inspect the image, video or carousel, ad copy, CTA and sample analysis. Enter a brand under **Adapt for My Brand** to preview three fixture-based concepts. Close with Escape, the close button or the backdrop.

A direct link such as `/overview?run=roam-us&ad=ridge` opens the sample video drawer. Custom scan IDs resolve in the browser that created them. Browser storage contains only scan parameters and timestamps. API keys do not belong there.

### Metric definitions

- The four KPI cards describe active ads in the selected run. The creative library includes active and inactive observations. Filtering a category changes the grid, while the KPIs stay at scan level.
- The static share includes image and carousel placements. The hook score averages the active ads’ sample scores.
- The **Winner** badge uses a configurable-in-code default of 60 or more active days (see `isWinner` in `lib/model.ts`). It represents observed longevity. Profit and ROAS are unknown.
- The newest-first sort uses the start date. An inactive ad retains its observed duration.

## Supabase schema

Apply `supabase/migrations/0001_phase_one.sql` once to a fresh Supabase project using the SQL Editor, or through your existing Supabase migration workflow. The migration depends on Supabase Auth’s `auth.users`, `auth.uid()` and built-in API roles. Running the UI does not apply the migration or require a linked database.

| Table | Relationship and purpose |
| --- | --- |
| `scan_runs` | Owner, requested source, market, limit, status, pipeline stage and observed count |
| `ads_raw` | Per-run source observations. Unique on run, platform and external ad ID |
| `ad_analysis` | One analysis per ad. Scores range from 1 to 10. Categories, risk and JSON shape have database constraints |

The three application tables use row-level security. Authenticated reads follow ownership from run to ad to analysis. A trusted server using the service role can write. Deleting a run removes its ad observations and analyses. A nullable media field reserves space for the private storage object path. Storage bucket setup and media caching belong to Phase 2.

## Integration settings

Copy `.env.example` to `.env.local` when you connect services. The template includes your selected identifiers:

| Setting | Requested value |
| --- | --- |
| Meta actor | `apify/facebook-ads-scraper` |
| Google actor | `parseforge/google-ads-scraper` |
| AI provider | Google Gemini |
| Classification model | `gemini-3.5-flash-lite` |
| Multimodal scoring model | `gemini-3.8-flash` |

The actor IDs and model IDs are recorded as supplied. Live access, input contracts and model availability require verification at integration time. Secret values are blank and server-side. Only the Supabase project URL and publishable key use the public prefix.

Phase 2 covers Apify triggers, webhooks and private Storage caching. Phase 3 covers the Decision Model, strict JSON scoring and generated variations. Both are deferred until **Next**.

