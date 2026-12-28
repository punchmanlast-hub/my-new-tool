import { NextResponse } from "next/server"
import { classifyAndScoreAd, type RawAdInput } from "@/lib/decision-engine"
import { getCachedBrandScan } from "@/lib/supabase"

export const runtime = "nodejs"

interface ScrapeRequest {
  brand: string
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
  return items.map((item, idx) => ({
    id: String(item.adArchiveID || item.id || `${platform}-${idx}-${Date.now()}`),
    brand,
    platform,
    format:
      String(item.displayFormat || item.format || "").toLowerCase().includes("video")
        ? "video"
        : String(item.displayFormat || item.format || "").toLowerCase().includes("carousel")
          ? "carousel"
          : "image",
    headline: String(item.title || item.headline || `${brand} Campaign #${idx + 1}`),
    primaryText: String(item.body || item.adCreativeBody || item.description || item.text || ""),
    cta: String(item.ctaText || item.callToAction || "Learn More"),
    daysActive: Number(item.daysActive || 14),
    active: item.isActive !== false,
    posterUrl: typeof item.imageUrl === "string" ? item.imageUrl : undefined,
  }))
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as ScrapeRequest
    const brand = (body.brand || "").trim()
    const platform = body.platform || "both"
    const country = (body.country || "US").toUpperCase()
    const limit = Math.min(Math.max(Number(body.limit || 25), 5), 100)

    if (!brand) {
      return NextResponse.json({ error: "Brand name is required." }, { status: 400 })
    }

    // 1. Smart 24h Cache Check (saves Apify Free Tier credits)
    if (!body.forceRefresh) {
      const cached = await getCachedBrandScan(brand, platform)
      if (cached) {
        return NextResponse.json({
          source: "supabase-cache",
          brand,
          platform,
          cachedRun: cached,
          message: "Served from 24h Supabase cache (0 Apify credits used).",
        })
      }
    }

    const token = process.env.APIFY_API_TOKEN
    if (!token) {
      // Zero-cost graceful fallback when APIFY_API_TOKEN is not configured yet
      const demoRaw: RawAdInput[] = [
        {
          brand,
          platform: platform === "google" ? "google" : "meta",
          format: "video",
          headline: `Stop wasting money on weak alternatives — try ${brand}`,
          primaryText: `Tired of paying full price? Get 25% OFF your first ${brand} starter kit today with our 30-day money-back guarantee.`,
          cta: "Claim 25% Off",
          daysActive: 68,
          active: true,
        },
        {
          brand,
          platform: platform === "meta" ? "meta" : "google",
          format: "image",
          headline: `${brand} Flash Sale: Free Shipping Today Only`,
          primaryText: `Save $40 on our #1 best-seller rated 4.9 stars by 12,000+ customers. Limited-time bundle deal ends tonight.`,
          cta: "Shop Now",
          daysActive: 32,
          active: true,
        },
        {
          brand,
          platform: "meta",
          format: "carousel",
          headline: `Why 10,000+ buyers switched to ${brand}`,
          primaryText: `Struggling with slow results? Finally fix the problem in 7 days without expensive add-ons.`,
          cta: "Try Risk-Free",
          daysActive: 45,
          active: true,
        },
      ]

      return NextResponse.json({
        source: "demo-fallback",
        brand,
        platform,
        ads: demoRaw.map((ad, i) => classifyAndScoreAd(ad, i)),
        message: "APIFY_API_TOKEN not set. Returned Decision-Model-scored demo ads. Add APIFY_API_TOKEN in .env.local for live scraping.",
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
    return NextResponse.json({
      source: "apify-live",
      brand,
      platform,
      total: scored.length,
      ads: scored,
    })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Scrape pipeline error" },
      { status: 500 },
    )
  }
}
