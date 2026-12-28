import { classifyAndScoreAd, type ScoredAd } from "./decision-engine"
import type { Category, Format, Platform } from "./model"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "") || ""
const SUPABASE_KEY =
  process.env.SUPABASE_SECRET_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || ""

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_KEY)
}

async function supabaseFetch(path: string, init?: RequestInit) {
  if (!isSupabaseConfigured()) return null
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  })
  if (!res.ok) {
    throw new Error(`Supabase REST error ${res.status}: ${await res.text()}`)
  }
  const text = await res.text()
  return text ? JSON.parse(text) : null
}

interface RawRow {
  id: string
  platform: Exclude<Platform, "both">
  ad_external_id: string
  format: Format
  primary_text: string | null
  headline: string | null
  cta_text: string | null
  media_storage_url: string | null
  days_active: number | null
  is_active: boolean
}

interface AnalysisRow {
  ad_id: string
  category_bucket: Category
  hook_text: string
  hook_score: number
  offer_summary: string | null
  offer_strength: number
  durability_label: string
  claim_risk: "low" | "med" | "high"
  why_it_works: string | null
  raw_json?: Record<string, unknown>
}

/**
 * Smart 24h Cache Lookup: checks scan_runs, fetches ads_raw + ad_analysis,
 * and reconstructs full ScoredAd[] so repeat searches use 0 Apify credits.
 */
export async function getCachedBrandScan(brand: string, platform: string): Promise<{
  runId: string
  createdAt: string
  ads: ScoredAd[]
} | null> {
  if (!isSupabaseConfigured()) return null
  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const query = `scan_runs?brand_name=ilike.${encodeURIComponent(brand)}&platform=eq.${encodeURIComponent(platform)}&status=eq.done&created_at=gte.${encodeURIComponent(since)}&order=created_at.desc&limit=1`
    const runs = await supabaseFetch(query)
    if (!Array.isArray(runs) || runs.length === 0) return null

    const run = runs[0] as { id: string; created_at: string }
    const rawRows = (await supabaseFetch(
      `ads_raw?run_id=eq.${encodeURIComponent(run.id)}&order=days_active.desc.nullslast`,
    )) as RawRow[] | null

    if (!Array.isArray(rawRows) || rawRows.length === 0) return null

    const adIds = rawRows.map((r) => r.id)
    const analysisRows = (await supabaseFetch(
      `ad_analysis?ad_id=in.(${adIds.map((id) => encodeURIComponent(id)).join(",")})`,
    )) as AnalysisRow[] | null

    const analysisByAdId = new Map<string, AnalysisRow>()
    if (Array.isArray(analysisRows)) {
      for (const a of analysisRows) analysisByAdId.set(a.ad_id, a)
    }

    const ads: ScoredAd[] = rawRows.map((row, idx) => {
      const base = classifyAndScoreAd(
        {
          id: row.ad_external_id,
          brand,
          platform: row.platform,
          format: row.format,
          headline: row.headline || "",
          primaryText: row.primary_text || "",
          cta: row.cta_text || "Learn More",
          daysActive: row.days_active ?? 14,
          active: row.is_active,
          posterUrl: row.media_storage_url || undefined,
        },
        idx,
      )
      const saved = analysisByAdId.get(row.id)
      if (!saved) return base
      return {
        ...base,
        category: saved.category_bucket || base.category,
        hook: saved.hook_text || base.hook,
        score: Number(saved.hook_score) || base.score,
        hookScore100: Math.round((Number(saved.hook_score) || base.score) * 10),
        offer: saved.offer_summary || base.offer,
        strength: Number(saved.offer_strength) || base.strength,
        durability: saved.durability_label || base.durability,
        risk: saved.claim_risk || base.risk,
        why: saved.why_it_works || base.why,
      }
    })

    return { runId: run.id, createdAt: run.created_at, ads }
  } catch {
    return null
  }
}

/**
 * Auto-save a completed scan run, its ads_raw rows, and ad_analysis rows to Supabase.
 * Fails gracefully (returns saved: false) if Supabase is not configured or schema is missing.
 */
export async function saveScanRunToSupabase(params: {
  brand: string
  sourceUrl?: string
  country: string
  platform: Platform
  limit: number
  ads: ScoredAd[]
}): Promise<{ saved: boolean; runId?: string; count: number; reason?: string }> {
  if (!isSupabaseConfigured() || params.ads.length === 0) {
    return { saved: false, count: 0, reason: "Supabase not configured or empty ads" }
  }

  try {
    const allowedLimit = [50, 100, 250].includes(params.limit) ? params.limit : 50
    const runPayload: Record<string, unknown> = {
      brand_name: params.brand.slice(0, 160),
      source_url: params.sourceUrl || null,
      country: params.country.slice(0, 2).toUpperCase(),
      platform: params.platform,
      ad_limit: allowedLimit,
      status: "done",
      pipeline_stage: "ready",
      total_ads: params.ads.length,
    }
    if (process.env.SUPABASE_DEFAULT_OWNER_ID) {
      runPayload.owner_id = process.env.SUPABASE_DEFAULT_OWNER_ID
    }

    const createdRuns = await supabaseFetch("scan_runs", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(runPayload),
    })

    const runId = Array.isArray(createdRuns) ? createdRuns[0]?.id : createdRuns?.id
    if (!runId) return { saved: false, count: 0, reason: "Could not obtain scan_runs id" }

    const rawPayload = params.ads.map((ad) => ({
      run_id: runId,
      platform: ad.platform,
      ad_external_id: ad.id,
      format: ad.format,
      primary_text: ad.copy,
      headline: ad.title,
      cta_text: ad.cta,
      media_storage_url: ad.poster,
      days_active: ad.days,
      is_active: ad.active,
    }))

    const insertedAds = (await supabaseFetch("ads_raw", {
      method: "POST",
      headers: { Prefer: "return=representation,resolution=ignore-duplicates" },
      body: JSON.stringify(rawPayload),
    })) as Array<{ id: string; ad_external_id: string }> | null

    if (Array.isArray(insertedAds) && insertedAds.length > 0) {
      const adByExtId = new Map(params.ads.map((a) => [a.id, a]))
      const analysisPayload = insertedAds
        .map((row) => {
          const ad = adByExtId.get(row.ad_external_id)
          if (!ad) return null
          return {
            ad_id: row.id,
            category_bucket: ad.category,
            hook_text: ad.hook,
            hook_score: Math.min(10, Math.max(1, Number(ad.score.toFixed(1)))),
            offer_summary: ad.offer,
            offer_strength: Math.min(10, Math.max(1, Number(ad.strength.toFixed(1)))),
            durability_label: ad.durability,
            claim_risk: ad.risk,
            why_it_works: ad.why,
            raw_json: {
              binaryFlags: ad.binaryFlags,
              ctaGrade: ad.ctaGrade,
              hookScore100: ad.hookScore100,
            },
          }
        })
        .filter(Boolean)

      if (analysisPayload.length > 0) {
        await supabaseFetch("ad_analysis", {
          method: "POST",
          headers: { Prefer: "resolution=ignore-duplicates" },
          body: JSON.stringify(analysisPayload),
        })
      }
    }

    return { saved: true, runId, count: params.ads.length }
  } catch (err) {
    return {
      saved: false,
      count: 0,
      reason: err instanceof Error ? err.message : "Supabase write skipped",
    }
  }
}
