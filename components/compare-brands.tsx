"use client"

import { useState } from "react"
import { ArrowLeftRight, Play } from "lucide-react"
import type { ScoredAd } from "@/lib/decision-engine"

interface BrandStats {
  brand: string
  total: number
  avgHook: number
  offerPct: number
  promoPct: number
  problemPct: number
  topCta: string
}

function computeStats(brand: string, ads: ScoredAd[]): BrandStats {
  const total = ads.length || 1
  const avgHook = Math.round(ads.reduce((s, a) => s + a.hookScore100, 0) / total)
  const offerPct = Math.round((ads.filter((a) => a.binaryFlags.isOffer === 1).length / total) * 100)
  const promoPct = Math.round((ads.filter((a) => a.binaryFlags.isPromo === 1).length / total) * 100)
  const problemPct = Math.round((ads.filter((a) => a.binaryFlags.isProblemSolution === 1).length / total) * 100)
  const topCta = ads[0]?.cta || "Learn More"
  return { brand, total: ads.length, avgHook, offerPct, promoPct, problemPct, topCta }
}

export function CompareBrands() {
  const [brandA, setBrandA] = useState("Gymshark")
  const [brandB, setBrandB] = useState("Alo Yoga")
  const [loading, setLoading] = useState(false)
  const [statsA, setStatsA] = useState<BrandStats | null>(null)
  const [statsB, setStatsB] = useState<BrandStats | null>(null)

  async function runComparison() {
    setLoading(true)
    try {
      const [resA, resB] = await Promise.all([
        fetch("/api/scrape", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ brand: brandA, platform: "both", limit: 20 }),
        }).then((r) => r.json()),
        fetch("/api/scrape", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ brand: brandB, platform: "both", limit: 20 }),
        }).then((r) => r.json()),
      ])
      setStatsA(computeStats(brandA, resA.ads || []))
      setStatsB(computeStats(brandB, resB.ads || []))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: "grid", gap: "20px", maxWidth: "960px" }}>
      <div>
        <h1 style={{ fontSize: "24px", fontWeight: 700, margin: 0 }}>Competitor Head-to-Head Comparison</h1>
        <p style={{ opacity: 0.75, marginTop: "4px" }}>
          Compare two brands side-by-side on Hook Score, Offer/Promo mix, Problem-Solution ratio, and Top CTA.
        </p>
      </div>

      <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
        <input value={brandA} onChange={(e) => setBrandA(e.target.value)} placeholder="Brand A" style={{ padding: "10px", borderRadius: "8px", border: "1px solid rgba(148,163,184,0.3)", flex: 1 }} />
        <ArrowLeftRight size={18} />
        <input value={brandB} onChange={(e) => setBrandB(e.target.value)} placeholder="Brand B" style={{ padding: "10px", borderRadius: "8px", border: "1px solid rgba(148,163,184,0.3)", flex: 1 }} />
        <button
          onClick={runComparison}
          disabled={loading}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "10px 18px",
            borderRadius: "8px",
            background: "#4f46e5",
            color: "#fff",
            fontWeight: 600,
            border: "none",
            cursor: "pointer",
          }}
        >
          <Play size={16} /> {loading ? "Comparing..." : "Compare Now"}
        </button>
      </div>

      {statsA && statsB && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
          {[statsA, statsB].map((st) => (
            <div key={st.brand} style={{ padding: "20px", borderRadius: "12px", border: "1px solid rgba(148,163,184,0.25)", display: "grid", gap: "10px" }}>
              <h2 style={{ margin: 0, fontSize: "20px" }}>{st.brand}</h2>
              <div>Ads Analyzed: <strong>{st.total}</strong></div>
              <div>Avg Hook Score: <strong>{st.avgHook}/100</strong></div>
              <div>Offer Ads: <strong>{st.offerPct}%</strong></div>
              <div>Promo / Discount Ads: <strong>{st.promoPct}%</strong></div>
              <div>Problem–Solution Ads: <strong>{st.problemPct}%</strong></div>
              <div>Top CTA: <strong>{st.topCta}</strong></div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
