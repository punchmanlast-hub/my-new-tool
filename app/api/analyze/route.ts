import { NextResponse } from "next/server"
import { classifyAndScoreAd, type RawAdInput } from "@/lib/decision-engine"

export const runtime = "nodejs"

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { ads?: RawAdInput[] }
    if (!Array.isArray(body.ads) || body.ads.length === 0) {
      return NextResponse.json({ error: "Provide at least one ad in `ads` array." }, { status: 400 })
    }

    const scored = body.ads.map((ad, idx) => classifyAndScoreAd(ad, idx))
    return NextResponse.json({
      source: "decision-model-free",
      total: scored.length,
      ads: scored,
    })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Analysis failed" },
      { status: 500 },
    )
  }
}
