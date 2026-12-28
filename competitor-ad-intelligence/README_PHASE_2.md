# Competitor Ad Intelligence — Phase 2 (100% Free-of-Cost Stack)

## What Was Upgraded in Phase 2
1. **Live Apify Scraping API (`app/api/scrape/route.ts`)** — Connects to `apify/facebook-ads-scraper` and `parseforge/google-ads-scraper` using Apify's Free Tier ($5/mo credits), with automatic Demo Fallback when no token is configured.
2. **Smart 24h Supabase Caching (`lib/supabase.ts`)** — Checks Supabase before calling Apify so repeat brand searches cost **0 credits**.
3. **Hybrid Decision Model (`lib/decision-engine.ts`)** — Zero-cost deterministic binary classification (`isOffer`, `isPromo`, `isProblemSolution`), `0–100` Hook Score, Offer Extraction, CTA Grading (`A+` to `C`), and One-Click CSV Export.
4. **Zero-Credit Backup (`app/import/page.tsx`)** — Paste ad copy directly or upload `.json` / `.csv` files for instant scoring even if Apify credits run out.
5. **Competitor Comparison (`app/compare/page.tsx`)** — Side-by-side Brand A vs Brand B comparison.

## 100% Free Deployment Steps
1. Run `npm install && npm run dev` locally.
2. Copy `.env.example` to `.env.local` and add your free keys:
   - **Supabase Free Tier:** `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SECRET_KEY` (run `supabase/migrations/0001_phase_one.sql` in Supabase SQL Editor).
   - **Apify Free Tier:** `APIFY_API_TOKEN` (optional — tool works in Demo + Manual Import mode even without it).
3. Push to GitHub and deploy on **Vercel Free Tier**.
