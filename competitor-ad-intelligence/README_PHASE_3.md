# Competitor Ad Intelligence — Phase 3 (Production-Ready Free Stack)

## Upgrades Included in Phase 3
1. **Main Dashboard Wired to Live API (`components/workspace.tsx`, `app/api/scrape/route.ts`)**
   - Starting a scan in **Scan workspace** calls `/api/scrape`, runs Apify (when `APIFY_API_TOKEN` is set) or smart Decision-Model demo fallback, and renders live scored ads in **Pipeline**, **Ad overview**, and **Deep Dive**.
2. **Supabase Auto-Save + 24h Smart Cache (`lib/supabase.ts`, `supabase/migrations/0002_phase_three_cache.sql`)**
   - Automatically saves `scan_runs`, `ads_raw`, and `ad_analysis` to Supabase Free Tier.
   - Repeat searches for the same brand within 24 hours are served from Supabase (**0 Apify credits used**).
3. **Full Signaldesk Theme Matching (`components/manual-import.tsx`, `components/compare-brands.tsx`, `app/globals.css`)**
   - `/import` and `/compare` now match the exact Signaldesk forest-green & lime design system.
4. **Gemini Free Tier AI Adaptation (`app/api/adapt/route.ts`, `components/deep-dive.tsx`)**
   - Clicking **Adapt for My Brand** inside any ad's Deep Dive drawer generates 3 tailored hooks, copy angles, and CTAs using `GEMINI_API_KEY` (with automatic smart-template fallback if no key is set).
5. **One-Click CSV Export + Winner & Scaling Alerts (`components/overview.tsx`, `components/creative-card.tsx`)**
   - Export any brand's filtered or full ad library directly from **Ad overview**.
   - Filter instantly by **Evergreen Winners (60d+)**, **Scaling (21–59d)**, or **Active only**, with inline binary flags (`Offer / Promo / Problem–Solution`) and Hook Score (`0–100`).

## Quick Setup (Vercel + Supabase + Apify + Gemini — All Free Tier)
1. In **Supabase SQL Editor**, run `supabase/migrations/0001_phase_one.sql` and then `supabase/migrations/0002_phase_three_cache.sql`.
2. In **Vercel Project Settings -> Environment Variables** (or `.env.local`), add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SECRET_KEY`
   - `APIFY_API_TOKEN` (optional — free $5/mo credits)
   - `GEMINI_API_KEY` (optional — free tier from Google AI Studio)
3. Redeploy on Vercel and start scanning!
