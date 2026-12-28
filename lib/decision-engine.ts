import type { Category, Creative, Format, Platform } from "./model"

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

export interface BinaryFlags {
  isOffer: 0 | 1
  isPromo: 0 | 1
  isProblemSolution: 0 | 1
}

export interface ScoredAd extends Creative {
  binaryFlags: BinaryFlags
  ctaGrade: "A+" | "A" | "B" | "C"
  hookScore100: number
}

const OFFER_REGEX = /\b(free|trial|bonus|bundle|gift|guarantee|money[- ]back|bogo|starter kit|sample)\b/i
const PROMO_REGEX = /(\d+%\s*off|\$\d+\s*off|save\s*\$?\d+|discount|promo|code|flash sale|limited[- ]time|today only|deal)/i
const PROBLEM_REGEX = /\b(tired of|stop wasting|struggling|sick of|fix|solve|pain|problem|without|never again|finally|say goodbye|frustrated)\b/i
const URGENCY_REGEX = /\b(now|today|limited|ends soon|last chance|hurry|only \d+ left|before it sells out)\b/i
const SOCIAL_PROOF_REGEX = /\b(\d+[k+,\.]*\s*(customers|reviews|users|people|5-star)|rated|trusted by|best[- ]seller|#1|award)\b/i
const NUMBER_HOOK_REGEX = /\b\d+(%|x|\+|k|m| days| mins| seconds| hours)\b/i

export function classifyAndScoreAd(raw: RawAdInput, index = 0): ScoredAd {
  const headline = (raw.headline || "").trim()
  const body = (raw.primaryText || "").trim()
  const fullText = `${headline} ${body}`.trim()
  const firstLine = headline || body.split(/[\n.!?]/)[0]?.trim() || "Untitled Ad Hook"

  // Binary Classification (1 / 0)
  const isOffer: 0 | 1 = OFFER_REGEX.test(fullText) ? 1 : 0
  const isPromo: 0 | 1 = PROMO_REGEX.test(fullText) ? 1 : 0
  const isProblemSolution: 0 | 1 = PROBLEM_REGEX.test(fullText) ? 1 : 0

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
  } else if (/\b(founder|our story|why we built|mission|started in)\b/i.test(fullText)) {
    category = "Founder / Story"
  }

  // Hook Score (0 - 100)
  let hookScore100 = 48
  if (firstLine.length >= 18 && firstLine.length <= 85) hookScore100 += 12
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

  // CTA Grading
  const cta = (raw.cta || "Learn More").trim()
  let ctaGrade: "A+" | "A" | "B" | "C" = "B"
  if (/claim|get|start free|shop now|try|unlock|book/i.test(cta)) ctaGrade = "A+"
  else if (/buy|order|sign up|download|save/i.test(cta)) ctaGrade = "A"
  else if (/learn more|watch|see more/i.test(cta)) ctaGrade = "B"
  else ctaGrade = "C"

  const days = typeof raw.daysActive === "number" && raw.daysActive >= 0 ? raw.daysActive : 14
  const active = raw.active ?? true
  const format: Format = raw.format || "image"

  const score10 = Number((hookScore100 / 10).toFixed(1))

  return {
    id: raw.id || `ad-${Date.now()}-${index}`,
    title: headline || firstLine.slice(0, 64),
    art: ["#0f172a", "#312e81"],
    platform: raw.platform,
    format,
    poster: raw.posterUrl || "/creatives/daypack.webp",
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
    why: `Classified as ${category} (Offer:${isOffer}, Promo:${isPromo}, Problem-Solution:${isProblemSolution}) with ${hookScore100}/100 hook strength and ${ctaGrade} CTA.`,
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

export function adsToCSV(ads: ScoredAd[]): string {
  const headers = [
    "ID",
    "Platform",
    "Format",
    "Category",
    "Is_Offer",
    "Is_Promo",
    "Is_Problem_Solution",
    "Hook_Score_100",
    "Hook_Text",
    "Offer",
    "CTA",
    "CTA_Grade",
    "Days_Active",
    "Active",
  ]
  const escape = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`
  const rows = ads.map((ad) => [
    ad.id,
    ad.platform,
    ad.format,
    ad.category,
    ad.binaryFlags.isOffer,
    ad.binaryFlags.isPromo,
    ad.binaryFlags.isProblemSolution,
    ad.hookScore100,
    ad.hook,
    ad.offer,
    ad.cta,
    ad.ctaGrade,
    ad.days,
    ad.active,
  ])
  return [headers.join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n")
}
