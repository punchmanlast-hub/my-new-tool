-- Run once in a Supabase project. All writes are reserved for a trusted server.
begin;

create table public.scan_runs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  brand_name text not null check (length(trim(brand_name)) between 1 and 160),
  source_url text,
  country text not null check (country ~ '^[A-Z]{2}$'),
  platform text not null check (platform in ('meta', 'google', 'both')),
  ad_limit integer not null default 50 check (ad_limit in (50, 100, 250)),
  status text not null default 'queued'
    check (status in ('queued', 'scraping', 'analyzing', 'done', 'failed')),
  -- The stage distinguishes the two scraping steps and the two analysis steps.
  pipeline_stage text not null default 'queued'
    check (pipeline_stage in ('queued','scraping','downloading','categorizing','scoring','ready','failed')),
  total_ads integer not null default 0 check (total_ads >= 0),
  created_at timestamptz not null default now(),
  check (
    (status = 'queued' and pipeline_stage = 'queued') or
    (status = 'scraping' and pipeline_stage in ('scraping','downloading')) or
    (status = 'analyzing' and pipeline_stage in ('categorizing','scoring')) or
    (status = 'done' and pipeline_stage = 'ready') or
    (status = 'failed' and pipeline_stage = 'failed')
  )
);

create table public.ads_raw (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.scan_runs(id) on delete cascade,
  platform text not null check (platform in ('meta','google')),
  ad_external_id text not null check (length(trim(ad_external_id)) > 0),
  format text not null check (format in ('video','image','carousel')),
  primary_text text,
  headline text,
  cta_text text,
  -- Persist the private Storage object path here. Sign its URL at read time.
  media_storage_url text,
  start_date date,
  -- Snapshot of observed longevity at scan time. NULL means unknown.
  days_active integer check (days_active >= 0),
  is_active boolean not null,
  unique (run_id, platform, ad_external_id)
);

create table public.ad_analysis (
  id uuid primary key default gen_random_uuid(),
  ad_id uuid not null unique references public.ads_raw(id) on delete cascade,
  category_bucket text not null check (category_bucket in (
    'Offer / Promo','Problem–Solution','Product Announcement','Social Proof / UGC',
    'Lifestyle / Aspiration','Founder / Story'
  )),
  hook_text text not null,
  hook_score numeric(3,1) not null check (hook_score between 1 and 10),
  offer_summary text,
  offer_strength numeric(3,1) not null check (offer_strength between 1 and 10),
  durability_label text not null,
  claim_risk text not null check (claim_risk in ('low','med','high')),
  why_it_works text,
  raw_json jsonb not null check (jsonb_typeof(raw_json) = 'object')
);

create index scan_runs_owner_created_idx on public.scan_runs (owner_id, created_at desc);
create index ads_raw_run_longevity_idx on public.ads_raw (run_id, days_active desc nulls last);

alter table public.scan_runs enable row level security;
alter table public.ads_raw enable row level security;
alter table public.ad_analysis enable row level security;

revoke all on public.scan_runs, public.ads_raw, public.ad_analysis from public, anon, authenticated;
grant select on public.scan_runs, public.ads_raw, public.ad_analysis to authenticated;
grant select, insert, update, delete on public.scan_runs, public.ads_raw, public.ad_analysis to service_role;

create policy owner_reads_runs on public.scan_runs for select to authenticated
  using (owner_id = (select auth.uid()));
create policy owner_reads_ads on public.ads_raw for select to authenticated
  using (exists (select 1 from public.scan_runs r where r.id = run_id and r.owner_id = (select auth.uid())));
create policy owner_reads_analysis on public.ad_analysis for select to authenticated
  using (exists (
    select 1 from public.ads_raw a join public.scan_runs r on r.id = a.run_id
    where a.id = ad_id and r.owner_id = (select auth.uid())
  ));

commit;
