export const categories = [
  "Offer / Promo",
  "Problem–Solution",
  "Product Announcement",
  "Social Proof / UGC",
  "Lifestyle / Aspiration",
  "Founder / Story",
] as const

export type Category = (typeof categories)[number]
export type Platform = "meta" | "google" | "both"
export type Format = "video" | "image" | "carousel"
export type AdLimit = 50 | 100 | 250
export type SortKey = "longevity" | "hook" | "newest"
export type ScanSource = "apify-live" | "supabase-cache" | "demo-fallback" | "bundled-sample"
export type AlertFilter = "all" | "winner" | "scaling" | "active"

export interface BinaryFlags {
  isOffer: 0 | 1
  isPromo: 0 | 1
  isProblemSolution: 0 | 1
}

export const countries = {
  US: "United States",
  PK: "Pakistan",
  MX: "Mexico",
  IN: "India",
  GB: "United Kingdom",
  AE: "United Arab Emirates",
} as const
export type Country = keyof typeof countries

export interface ScanInput {
  brand: string
  sourceUrl?: string
  country: Country
  platform: Platform
  limit: AdLimit
}

export interface Creative {
  id: string
  brand?: string
  title: string
  art: [string, string]
  platform: Exclude<Platform, "both">
  format: Format
  poster: string
  video?: string
  slides?: string[]
  active: boolean
  days: number
  // Days from the observation date to the start date, including inactive time.
  startedDaysAgo: number
  category: Category
  hook: string
  score: number
  hookScore100?: number
  offer: string
  strength: number
  durability: string
  risk: "low" | "med" | "high"
  why: string
  copy: string
  cta: string
  ctaGrade?: "A+" | "A" | "B" | "C"
  binaryFlags?: BinaryFlags
  variations: [string, string, string]
}

export interface Scan extends ScanInput {
  id: string
  createdAt: number
  completedAt?: number
  status?: "running" | "done" | "failed"
  source?: ScanSource
  supabaseSaved?: boolean
  errorMessage?: string
  ads?: Creative[]
}

export const stages = [
  {
    title: "Scraping Ads (Apify)",
    detail: "Fetch competitor creatives or check 24h Supabase cache.",
  },
  {
    title: "Preparing Creatives",
    detail: "Normalize ad formats, copy, CTAs, and creative previews.",
  },
  {
    title: "Categorizing (Decision Model)",
    detail: "Run binary classification (Offer, Promo, Problem–Solution).",
  },
  {
    title: "Scoring Hooks & Offers",
    detail: "Calculate 0–100 Hook Score, Offer strength, and CTA grade.",
  },
  {
    title: "Ready",
    detail: "Explore results, export CSV, or adapt hooks with Gemini AI.",
  },
] as const

export function stageIndex(run: Scan, now: number) {
  if (run.status === "done" || run.completedAt !== undefined) return stages.length - 1
  if (run.status === "failed") return stages.length - 1
  const elapsedStep = Math.max(0, Math.floor((now - run.createdAt) / 900))
  // While waiting for live API response, hold at step 3 ("Scoring Hooks & Offers")
  if (run.status === "running") {
    return Math.min(stages.length - 2, elapsedStep)
  }
  return Math.min(stages.length - 1, elapsedStep)
}

export const platformLabel = (p: Platform) =>
  ({ both: "Both platforms", meta: "Meta", google: "Google" })[p]

export const formatLabel = (f: Format) =>
  ({ image: "Static", carousel: "Carousel", video: "Video" })[f]

export const sourceLabel = (s?: ScanSource) =>
  ({
    "apify-live": "Apify Live",
    "supabase-cache": "Supabase 24h Cache",
    "demo-fallback": "Demo Fallback",
    "bundled-sample": "Bundled Sample",
  })[s ?? "bundled-sample"]

export const isWinner = (ad: Creative) => ad.active && ad.days >= 60
export const isScaling = (ad: Creative) => ad.active && ad.days >= 21 && ad.days < 60

export const startDate = (run: Scan, ad: Creative) =>
  new Date(run.createdAt - ad.startedDaysAgo * 86400000)

export const dateLabel = (date: Date | number) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date)

export function parseTarget(
  input: string,
): Pick<ScanInput, "brand" | "sourceUrl"> & { sourcePlatform?: Platform } {
  const value = input.trim()
  if (!value) throw new Error("Enter a brand name or an ad library link.")
  if (!/^(?:[a-z][\w+.-]*:|www\.|[^\s/]+\.[a-z]{2,}(?:\/|$))/i.test(value)) {
    if (value.length > 160)
      throw new Error("Keep the brand name under 161 characters.")
    return { brand: value }
  }
  let url: URL
  try {
    url = new URL(/^[\w+.-]+:/i.test(value) ? value : "https://" + value)
  } catch {
    throw new Error("Enter a valid Meta or Google ad library link.")
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.port
  )
    throw new Error("Use a standard Meta or Google ad library link.")
  const isMeta =
    ["facebook.com", "www.facebook.com", "m.facebook.com"].includes(
      url.hostname,
    ) && /^\/ads\/library(?:\/|$)/.test(url.pathname)
  const isGoogle = url.hostname === "adstransparency.google.com"
  if (!isMeta && !isGoogle)
    throw new Error("Use a Meta Ad Library or Google Ads Transparency link.")
  return {
    brand: (
      url.searchParams.get("q")?.trim() ||
      (isMeta ? "Meta Ad Library" : "Google Ads Transparency")
    ).slice(0, 160),
    sourceUrl: url.href,
    sourcePlatform: isMeta ? "meta" : "google",
  }
}
