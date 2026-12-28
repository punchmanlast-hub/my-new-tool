-- Phase 3 upgrade: enables server-side auto-save & 24h smart caching without requiring per-user Auth login.
-- Run this in Supabase SQL Editor after 0001_phase_one.sql.
begin;

alter table public.scan_runs
  alter column owner_id drop not null;

alter table public.ad_analysis
  add column if not exists binary_flags jsonb not null default '{"isOffer":0,"isPromo":0,"isProblemSolution":0}'::jsonb,
  add column if not exists cta_grade text not null default 'B' check (cta_grade in ('A+','A','B','C')),
  add column if not exists hook_score_100 integer not null default 50 check (hook_score_100 between 0 and 100);

create index if not exists scan_runs_brand_cache_idx
  on public.scan_runs (lower(brand_name), platform, status, created_at desc);

commit;
