import { NextResponse } from "next/server"
import { classifyAndScoreAd, type RawAdInput } from "@/lib/decision-engine"
import { getCachedBrandScan, saveScanRunToSupabase } from "@/lib/supabase"

export const runtime = "nodejs"
export const maxDuration = 60

interface ScrapeRequest {
  brand: string
  sourceUrl?: string
  platform?: "meta" | "google" | "both"
  country?: string
  limit?: number
  forceRefresh?: boolean
}

async function runApifyActor(actorId: string, token: string, input: Record<string, unknown>) {
  const safeActorId = actorId.replace("/", "~")
  const url = `https://api.apify.com/v2/acts/${safeActorId}/run-sync-get-dataset-items?token=${encodeURIComponent(token)}&timeout=50`
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
  if (!res.ok) {
    const detail = await res.text().catch(() => "")
    throw new Error(`Apify actor ${actorId} failed (${res.status}): ${detail.slice(0, 180)}`)
  }
  const items = await res.json()
  return Array.isArray(items) ? items : []
}

function normalizeApifyItems(items: Record<string, unknown>[], platform: "meta" | "google", brand: string): RawAdInput[] {
  return items.map((item, idx) => {
    const snap = (item.snapshot && typeof item.snapshot === "object"
      ? (item.snapshot as Record<string, unknown>)
      : {}) as Record<string, unknown>
    const fmtRaw = String(item.displayFormat || snap.display_format || item.format || "").toLowerCase()
    const format = fmtRaw.includes("video")
      ? "video"
      : fmtRaw.includes("carousel") || fmtRaw.includes("dco")
        ? "carousel"
        : "image"

    const bodyObj = snap.body && typeof snap.body === "object" ? (snap.body as Record<string, unknown>) : null
    const primaryText = String(
      item.body ||
        item.adCreativeBody ||
        bodyObj?.text ||
        item.description ||
        item.text ||
        "",
    )
    const headline = String(
      item.title ||
        item.headline ||
        snap.title ||
        `${brand} Campaign #${idx + 1}`,
    )
    const cta = String(item.ctaText || snap.cta_text || item.callToAction || "Learn More")
    const imgCandidate =
      (typeof item.imageUrl === "string" && item.imageUrl) ||
      (typeof snap.page_profile_picture_url === "string" && snap.page_profile_picture_url) ||
      undefined

    return {
      id: String(item.adArchiveID || item.ad_archive_id || item.id || `${platform}-${idx}-${Date.now()}`),
      brand,
      platform,
      format,
      headline,
      primaryText,
      cta,
      daysActive: Number(item.daysActive || 14),
      active: item.isActive !== false && item.is_active !== false,
      posterUrl: imgCandidate,
    }
  })
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as ScrapeRequest
    const brand = (body.brand || "").trim()
    const platform = body.platform || "both"
    const country = (body.country || "US").toUpperCase()
    const limit = Math.min(Math.max(Number(body.limit || 10), 5), 10)

    if (!brand) {
      return NextResponse.json({ error: "Brand name is required." }, { status: 400 })
    }

    if (!body.forceRefresh) {
      const cached = await getCachedBrandScan(brand, platform)
      if (cached && cached.ads.length > 0) {
        return NextResponse.json({
          source: "supabase-cache",
          brand,
          platform,
          total: cached.ads.length,
          ads: cached.ads,
          supabaseSaved: true,
          message: "Served from 24h Supabase cache (0 Apify credits used).",
        })
      }
    }

    const token = process.env.APIFY_API_TOKEN
    if (!token) {
      return NextResponse.json({ error: "APIFY_API_TOKEN is missing in Vercel." }, { status: 400 })
    }

    const rawAds: RawAdInput[] = []
    if (platform === "meta" || platform === "both") {
      const metaActor = process.env.APIFY_META_ACTOR_ID || "apify/facebook-ads-scraper"
      const fbUrl =
        body.sourceUrl && body.sourceUrl.includes("facebook.com/ads/library")
          ? body.sourceUrl
          : `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=${country}&q=${encodeURIComponent(brand)}&search_type=keyword_unordered&media_type=all`

      const metaItems = await runApifyActor(metaActor, token, {
        startUrls: [{ url: fbUrl }],
        resultsLimit: limit,
      })
      rawAds.push(...normalizeApifyItems(metaItems, "meta", brand))
    }

    if (platform === "google" || platform === "both") {
      const googleActor = process.env.APIFY_GOOGLE_ACTOR_ID || "parseforge/google-ads-scraper"
      try {
        const googleItems = await runApifyActor(googleActor, token, {
          query: brand,
          country,
          maxItems: limit,
        })
        rawAds.push(...normalizeApifyItems(googleItems, "google", brand))
      } catch {
        if (platform === "google") throw new Error("Google Ads actor failed. Try Meta platform.")
      }
    }

    const scored = rawAds.map((ad, idx) => classifyAndScoreAd(ad, idx))
    const saveResult = await saveScanRunToSupabase({
      brand,
      sourceUrl: body.sourceUrl,
      country,
      platform,
      limit,
      ads: scored,
    })

    return NextResponse.json({
      source: "apify-live",
      brand,
      platform,
      total: scored.length,
      ads: scored,
      supabaseSaved: saveResult.saved,
    })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Scrape pipeline error" },
      { status: 500 },
    )
  }
}
