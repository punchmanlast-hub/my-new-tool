import type { BinaryFlags, Category, Creative, Format, Platform } from "./model"

export type { BinaryFlags }

export interface RawAdInput {
  id?: string
  brand?: string
  platform: Exclude<Platform, "both">
  format?: Format
  headline?: string
  primaryText: string
  cta?: string
  daysActive?: number
  active?: boolean
  posterUrl?: string
}

export interface ScoredAd extends Creative {
  binaryFlags: BinaryFlags
  ctaGrade: "A+" | "A" | "B" | "C"
  hookScore100: number
}

const LOCAL_POSTERS = ["daypack", "ridge", "sling", "cubes", "studio", "tote"] as const

const OFFER_REGEX = /\b(free|trial|bonus|bundle|gift|guarantee|money[- ]back|bogo|starter kit|sample|shipping)\b/i
const PROMO_REGEX = /(\d+%\s*off|\$\d+\s*off|save\s*\$?\d+|discount|promo|code|flash sale|limited[- ]time|today only|deal)/i
const PROBLEM_REGEX = /\b(tired of|stop wasting|struggling|sick of|fix|solve|pain|problem|without|never again|finally|say goodbye|frustrated|clutter|mess)\b/i
const URGENCY_REGEX = /\b(now|today|limited|ends soon|last chance|hurry|only \d+ left|before it sells out|tonight)\b/i
const SOCIAL_PROOF_REGEX = /\b(\d+[k+,\.]*\s*(customers|reviews|users|people|buyers|5-star)|rated|trusted by|best[- ]seller|#1|award)\b/i
const NUMBER_HOOK_REGEX = /\b\d+(%|x|\+|k|m| days| mins| seconds| hours)\b/i

export function inferBinaryFlags(text: string): BinaryFlags {
  return {
    isOffer: OFFER_REGEX.test(text) ? 1 : 0,
    isPromo: PROMO_REGEX.test(text) ? 1 : 0,
    isProblemSolution: PROBLEM_REGEX.test(text) ? 1 : 0,
  }
}

export function gradeCta(cta: string): "A+" | "A" | "B" | "C" {
  if (/claim|get|start free|shop now|try|unlock|book/i.test(cta)) return "A+"
  if (/buy|order|sign up|download|save|view the bundle/i.test(cta)) return "A"
  if (/learn more|watch|see more|explore|discover|read|see the/i.test(cta)) return "B"
  return "C"
}

export function classifyAndScoreAd(raw: RawAdInput, index = 0): ScoredAd {
  const headline = (raw.headline || "").trim()
  const body = (raw.primaryText || "").trim()
  const fullText = `${headline} ${body}`.trim()
  const firstLine = headline || body.split(/[\n.!?]/)[0]?.trim() || "Untitled Ad Hook"

  // Binary Classification (1 / 0)
  const { isOffer, isPromo, isProblemSolution } = inferBinaryFlags(fullText)

  // Primary Category Bucket
  let category: Category = "Lifestyle / Aspiration"
  if (isOffer === 1 || isPromo === 1) {
    category = "Offer / Promo"
  } else if (isProblemSolution === 1) {
    category = "Problem–Solution"
  } else if (SOCIAL_PROOF_REGEX.test(fullText)) {
    category = "Social Proof / UGC"
  } else if (/\b(new|introducing|launching|meet the|just dropped|v2|edition)\b/i.test(fullText)) {
    category = "Product Announcement"
  } else if (/\b(founder|our story|why we built|mission|started in|workshop)\b/i.test(fullText)) {
    category = "Founder / Story"
  }

  // Hook Score (0 - 100)
  let hookScore100 = 48
  if (firstLine.length >= 16 && firstLine.length <= 85) hookScore100 += 12
  if (firstLine.includes("?")) hookScore100 += 10
  if (NUMBER_HOOK_REGEX.test(firstLine)) hookScore100 += 10
  if (PROBLEM_REGEX.test(firstLine)) hookScore100 += 10
  if (PROMO_REGEX.test(firstLine) || OFFER_REGEX.test(firstLine)) hookScore100 += 8
  if (URGENCY_REGEX.test(fullText)) hookScore100 += 6
  if (SOCIAL_PROOF_REGEX.test(fullText)) hookScore100 += 6
  hookScore100 = Math.min(99, Math.max(25, hookScore100))

  // Offer extraction & strength (1-10)
  const promoMatch = fullText.match(PROMO_REGEX)
  const offerMatch = fullText.match(OFFER_REGEX)
  const extractedOffer = promoMatch
    ? promoMatch[0]
    : offerMatch
      ? offerMatch[0]
      : "No explicit discount/offer"

  const strength = Math.min(
    10,
    Math.max(
      3,
      4 + (isPromo ? 3 : 0) + (isOffer ? 2 : 0) + (URGENCY_REGEX.test(fullText) ? 1 : 0),
    ),
  )

  const cta = (raw.cta || "Learn More").trim()
  const ctaGrade = gradeCta(cta)

  const days = typeof raw.daysActive === "number" && raw.daysActive >= 0 ? raw.daysActive : 14
  const active = raw.active ?? true
  const format: Format = raw.format || "image"
  const score10 = Number((hookScore100 / 10).toFixed(1))

  // Short art lines for card visual overlay when using local fallback posters
  const words = firstLine.split(/\s+/).filter(Boolean)
  const line1 = words.slice(0, 2).join(" ") || (raw.brand || "Ad")
  const line2 = words.slice(2, 4).join(" ") || category.split(" ")[0]

  const poster =
    raw.posterUrl && /^https?:\/\//i.test(raw.posterUrl)
      ? raw.posterUrl
      : LOCAL_POSTERS[index % LOCAL_POSTERS.length]

  return {
    id: raw.id || `ad-${Date.now()}-${index}`,
    brand: raw.brand,
    title: headline || firstLine.slice(0, 64),
    art: [line1, line2],
    platform: raw.platform,
    format,
    poster,
    active,
    days,
    startedDaysAgo: days,
    category,
    hook: firstLine.slice(0, 120),
    score: score10,
    hookScore100,
    offer: extractedOffer,
    strength,
    durability: days >= 60 ? "Evergreen Winner" : days >= 21 ? "Scaling" : "Testing",
    risk: isPromo ? "med" : "low",
    why: `Classified as ${category} (Offer:${isOffer}, Promo:${isPromo}, Problem–Solution:${isProblemSolution}) with ${hookScore100}/100 hook strength and ${ctaGrade} CTA.`,
    copy: body || headline,
    cta,
    ctaGrade,
    binaryFlags: { isOffer, isPromo, isProblemSolution },
    variations: [
      `Question Hook: Still struggling with ${firstLine.slice(0, 42)}?`,
      `Offer-First Hook: ${extractedOffer !== "No explicit discount/offer" ? extractedOffer : "Limited-time bonus"} — ${firstLine.slice(0, 48)}`,
      `Social Proof Hook: Why 10,000+ buyers switched after seeing this.`,
    ],
  }
}

export function creativeToCSV(ads: Creative[]): string {
  const headers = [
    "ID",
    "Brand",
    "Platform",
    "Format",
    "Category",
    "Is_Offer",
    "Is_Promo",
    "Is_Problem_Solution",
    "Hook_Score_100",
    "Hook_Score_10",
    "Hook_Text",
    "Offer",
    "CTA",
    "CTA_Grade",
    "Days_Active",
    "Status_Tier",
    "Active",
  ]
  const escape = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`
  const rows = ads.map((ad) => {
    const flags = ad.binaryFlags ?? inferBinaryFlags(`${ad.title} ${ad.hook} ${ad.copy} ${ad.offer}`)
    const score100 = ad.hookScore100 ?? Math.round(ad.score * 10)
    const cGrade = ad.ctaGrade ?? gradeCta(ad.cta)
    const tier = !ad.active ? "Inactive" : ad.days >= 60 ? "Evergreen Winner" : ad.days >= 21 ? "Scaling" : "Testing"
    return [
      ad.id,
      ad.brand || "",
      ad.platform,
      ad.format,
      ad.category,
      flags.isOffer,
      flags.isPromo,
      flags.isProblemSolution,
      score100,
      ad.score.toFixed(1),
      ad.hook,
      ad.offer,
      ad.cta,
      cGrade,
      ad.days,
      tier,
      ad.active,
    ]
  })
  return [headers.join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n")
}

export const adsToCSV = creativeToCSV
