import { NextResponse } from "next/server"
import { classifyAndScoreAd, type RawAdInput } from "@/lib/decision-engine"
import { getCachedBrandScan, saveScanRunToSupabase } from "@/lib/supabase"

export const runtime = "nodejs"

interface ScrapeRequest {
  brand: string
  sourceUrl?: string
  platform?: "meta" | "google" | "both"
  country?: string
  limit?: number
  forceRefresh?: boolean
}

async function runApifyActor(actorId: string, token: string, input: Record<string, unknown>) {
  const url = `https://api.apify.com/v2/acts/${encodeURIComponent(actorId)}/run-sync-get-dataset-items?token=${encodeURIComponent(token)}&timeout=45`
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
  if (!res.ok) {
    throw new Error(`Apify actor ${actorId} failed (${res.status})`)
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

function buildDemoAds(brand: string, platform: "meta" | "google" | "both"): RawAdInput[] {
  const all: RawAdInput[] = [
    {
      brand,
      platform: "meta",
      format: "video",
      headline: `Stop wasting money on weak alternatives — try ${brand}`,
      primaryText: `Tired of paying full price? Get 25% OFF your first ${brand} starter kit today with our 30-day money-back guarantee.`,
      cta: "Claim 25% Off",
      daysActive: 78,
      active: true,
    },
    {
      brand,
      platform: "google",
      format: "image",
      headline: `${brand} Flash Sale: Free Shipping Today Only`,
      primaryText: `Save $40 on our #1 best-seller rated 4.9 stars by 12,000+ customers. Limited-time bundle deal ends tonight.`,
      cta: "Shop Now",
      daysActive: 41,
      active: true,
    },
    {
      brand,
      platform: "meta",
      format: "carousel",
      headline: `Why 10,000+ buyers switched to ${brand}`,
      primaryText: `Struggling with slow results? Finally fix the problem in 7 days without expensive add-ons.`,
      cta: "Try Risk-Free",
      daysActive: 64,
      active: true,
    },
    {
      brand,
      platform: "google",
      format: "image",
      headline: `Introducing the new ${brand} v2 Edition`,
      primaryText: `Meet the upgraded ${brand} lineup engineered for faster daily performance. Order today for priority dispatch.`,
      cta: "Discover Now",
      daysActive: 28,
      active: true,
    },
    {
      brand,
      platform: "meta",
      format: "video",
      headline: `How our founder built ${brand} from one prototype`,
      primaryText: `Our story started because we were frustrated by overpriced options. See why 18,000+ customers trust ${brand}.`,
      cta: "Read Our Story",
      daysActive: 19,
      active: true,
    },
    {
      brand,
      platform: "google",
      format: "image",
      headline: `What actually happens after 30 days with ${brand}?`,
      primaryText: `Rated 4.9 stars across 5,000+ verified reviews. See real customer results before the seasonal bonus ends.`,
      cta: "Learn More",
      daysActive: 11,
      active: false,
    },
  ]
  return all.filter((ad) => platform === "both" || ad.platform === platform)
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as ScrapeRequest
    const brand = (body.brand || "").trim()
    const platform = body.platform || "both"
    const country = (body.country || "US").toUpperCase()
    const limit = Math.min(Math.max(Number(body.limit || 50), 5), 250)

    if (!brand) {
      return NextResponse.json({ error: "Brand name is required." }, { status: 400 })
    }

    // 1. Smart 24h Cache Check (saves Apify Free Tier credits)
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
      const demoScored = buildDemoAds(brand, platform).map((ad, i) => classifyAndScoreAd(ad, i))
      const saveResult = await saveScanRunToSupabase({
        brand,
        sourceUrl: body.sourceUrl,
        country,
        platform,
        limit,
        ads: demoScored,
      })

      return NextResponse.json({
        source: "demo-fallback",
        brand,
        platform,
        total: demoScored.length,
        ads: demoScored,
        supabaseSaved: saveResult.saved,
        message: "APIFY_API_TOKEN not set. Returned Decision-Model-scored ads. Add APIFY_API_TOKEN in Vercel / .env.local for live scraping.",
      })
    }

    // 2. Live Apify Free Tier Scrape
    const rawAds: RawAdInput[] = []
    if (platform === "meta" || platform === "both") {
      const metaActor = process.env.APIFY_META_ACTOR_ID || "apify/facebook-ads-scraper"
      const metaItems = await runApifyActor(metaActor, token, {
        searchTerms: [brand],
        countryCode: country,
        maxItems: limit,
      })
      rawAds.push(...normalizeApifyItems(metaItems, "meta", brand))
    }

    if (platform === "google" || platform === "both") {
      const googleActor = process.env.APIFY_GOOGLE_ACTOR_ID || "parseforge/google-ads-scraper"
      const googleItems = await runApifyActor(googleActor, token, {
        query: brand,
        country,
        maxItems: limit,
      })
      rawAds.push(...normalizeApifyItems(googleItems, "google", brand))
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
