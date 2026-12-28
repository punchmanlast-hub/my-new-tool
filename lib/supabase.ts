import type { ScoredAd } from "./decision-engine"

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

/**
 * Smart 24h Cache Lookup: saves Apify Free Tier credits if the same brand
 * was already scraped in the last 24 hours.
 */
export async function getCachedBrandScan(brand: string, platform: string) {
  if (!isSupabaseConfigured()) return null
  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const query = `scan_runs?brand_name=ilike.${encodeURIComponent(brand)}&platform=eq.${encodeURIComponent(platform)}&status=eq.done&created_at=gte.${encodeURIComponent(since)}&order=created_at.desc&limit=1`
    const runs = await supabaseFetch(query)
    if (!Array.isArray(runs) || runs.length === 0) return null
    return runs[0]
  } catch {
    return null
  }
}

export async function saveAdsToSupabase(runId: string, ads: ScoredAd[]) {
  if (!isSupabaseConfigured() || ads.length === 0) return { saved: false, count: 0 }
  try {
    const payload = ads.map((ad) => ({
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
    await supabaseFetch("ads_raw", {
      method: "POST",
      headers: { Prefer: "resolution=ignore-duplicates" },
      body: JSON.stringify(payload),
    })
    return { saved: true, count: payload.length }
  } catch {
    return { saved: false, count: 0 }
  }
}
