import { NextResponse } from "next/server"

export const runtime = "nodejs"

interface AdaptRequest {
  userBrand: string
  competitorBrand?: string
  ad: {
    title: string
    hook: string
    copy: string
    offer: string
    cta: string
    category: string
    platform: string
    format: string
  }
}

interface Variation {
  angle: string
  hook: string
  body: string
  cta: string
}

function buildFallbackVariations(req: AdaptRequest): Variation[] {
  const b = req.userBrand.trim()
  const { category, offer, cta, format } = req.ad
  return [
    {
      angle: "Pain-Point Pattern Interrupt",
      hook: `Still settling for average results? Switch to ${b}.`,
      body: `Built for buyers who want ${category.toLowerCase()} clarity without the usual compromises. Open your ${format} creative with the before/after contrast.`,
      cta: cta || "Try It Now",
    },
    {
      angle: "Offer-First Direct Response",
      hook: `${b}: ${offer && offer !== "No explicit discount/offer" ? offer : "Limited-time starter bonus"} — today only.`,
      body: `Lead with the strongest value anchor in the first 2 seconds, then stack social proof and a risk-free guarantee.`,
      cta: "Claim Offer",
    },
    {
      angle: "Social Proof / UGC Angle",
      hook: `Why thousands of customers are switching to ${b} this month.`,
      body: `Film a natural first-person walkthrough showing ${b} solving one daily bottleneck in under 15 seconds.`,
      cta: "Shop Now",
    },
  ]
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as AdaptRequest
    const userBrand = (body.userBrand || "").trim()
    if (!userBrand || !body.ad) {
      return NextResponse.json({ error: "userBrand and ad details are required." }, { status: 400 })
    }

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      return NextResponse.json({
        source: "smart-template",
        variations: buildFallbackVariations(body),
        note: "Add GEMINI_API_KEY (Free Tier) in .env.local or Vercel for live AI-generated scripts.",
      })
    }

    const model = process.env.AI_CLASSIFICATION_MODEL || "gemini-2.5-flash"
    const prompt = `You are a senior performance marketing creative strategist.
Adapt this competitor ad for the brand "${userBrand}".
Competitor Ad:
- Platform: ${body.ad.platform}
- Format: ${body.ad.format}
- Category: ${body.ad.category}
- Hook: ${body.ad.hook}
- Copy: ${body.ad.copy}
- Offer: ${body.ad.offer}
- CTA: ${body.ad.cta}

Return strictly valid JSON with this exact shape:
{
  "variations": [
    { "angle": "short angle name", "hook": "scroll-stopping hook <= 14 words", "body": "2-sentence ad copy for ${userBrand}", "cta": "action CTA" },
    { "angle": "short angle name", "hook": "scroll-stopping hook <= 14 words", "body": "2-sentence ad copy for ${userBrand}", "cta": "action CTA" },
    { "angle": "short angle name", "hook": "scroll-stopping hook <= 14 words", "body": "2-sentence ad copy for ${userBrand}", "cta": "action CTA" }
  ]
}`

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`
    const geminiRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: "application/json",
        },
      }),
    })

    if (!geminiRes.ok) {
      return NextResponse.json({
        source: "smart-template",
        variations: buildFallbackVariations(body),
        note: `Gemini API returned ${geminiRes.status}; used smart fallback.`,
      })
    }

    const data = await geminiRes.json()
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text
    if (typeof rawText === "string") {
      const parsed = JSON.parse(rawText) as { variations?: Variation[] }
      if (Array.isArray(parsed.variations) && parsed.variations.length > 0) {
        return NextResponse.json({
          source: "gemini-free-tier",
          model,
          variations: parsed.variations.slice(0, 3),
        })
      }
    }

    return NextResponse.json({
      source: "smart-template",
      variations: buildFallbackVariations(body),
    })
  } catch {
    return NextResponse.json({ error: "Could not generate brand adaptations." }, { status: 500 })
  }
}
