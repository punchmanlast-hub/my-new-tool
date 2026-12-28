"use client"

import { useState, type FormEvent } from "react"
import { ArrowLeftRight, LoaderCircle, Play, Search, Trophy } from "lucide-react"
import { Button } from "./ui/button"
import type { ScoredAd } from "@/lib/decision-engine"

interface BrandStats {
  brand: string
  total: number
  avgHook: number
  offerPct: number
  promoPct: number
  problemPct: number
  winners: number
  topCta: string
  source: string
}

function computeStats(brand: string, ads: ScoredAd[], source: string): BrandStats {
  const total = ads.length || 1
  const avgHook = Math.round(ads.reduce((s, a) => s + (a.hookScore100 ?? Math.round(a.score * 10)), 0) / total)
  const offerPct = Math.round((ads.filter((a) => a.binaryFlags?.isOffer === 1).length / total) * 100)
  const promoPct = Math.round((ads.filter((a) => a.binaryFlags?.isPromo === 1).length / total) * 100)
  const problemPct = Math.round((ads.filter((a) => a.binaryFlags?.isProblemSolution === 1).length / total) * 100)
  const winners = ads.filter((a) => a.active && a.days >= 60).length
  const topCta = ads[0]?.cta || "Learn More"
  return { brand, total: ads.length, avgHook, offerPct, promoPct, problemPct, winners, topCta, source }
}

export function CompareBrands() {
  const [brandA, setBrandA] = useState("Gymshark")
  const [brandB, setBrandB] = useState("Alo Yoga")
  const [loading, setLoading] = useState(false)
  const [statsA, setStatsA] = useState<BrandStats | null>(null)
  const [statsB, setStatsB] = useState<BrandStats | null>(null)

  async function runComparison(e: FormEvent) {
    e.preventDefault()
    if (!brandA.trim() || !brandB.trim() || loading) return
    setLoading(true)
    try {
      const [resA, resB] = await Promise.all([
        fetch("/api/scrape", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ brand: brandA.trim(), platform: "both", limit: 50 }),
        }).then((r) => r.json()),
        fetch("/api/scrape", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ brand: brandB.trim(), platform: "both", limit: 50 }),
        }).then((r) => r.json()),
      ])
      setStatsA(computeStats(brandA.trim(), resA.ads || [], resA.source || "demo-fallback"))
      setStatsB(computeStats(brandB.trim(), resB.ads || [], resB.source || "demo-fallback"))
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="page-heading">
        <div className="eyebrow">
          <span className="tiny-line" /> HEAD-TO-HEAD BENCHMARK
        </div>
        <h1>Compare brands</h1>
        <p>
          Benchmark two competitors side-by-side on Hook Score, Offer/Promo mix, Problem–Solution share, and Evergreen Winners.
        </p>
      </div>

      <section className="panel scan-panel">
        <div className="scan-head">
          <div className="scan-icon">
            <ArrowLeftRight size={22} />
          </div>
          <div>
            <h2>Select two competitors</h2>
            <p>Uses 24h Supabase cache when available to keep Apify usage at 0 credits.</p>
          </div>
          <div className="scope-art" aria-hidden="true">
            <i />
            <i />
            <i />
            <span />
          </div>
        </div>
        <form onSubmit={runComparison} className="scan-form">
          <div className="compare-inputs">
            <label className="field">
              Competitor A
              <span className="input-wrap">
                <Search size={16} />
                <input
                  value={brandA}
                  onChange={(e) => setBrandA(e.target.value)}
                  placeholder="e.g. Gymshark"
                  required
                />
              </span>
            </label>
            <div className="vs-badge" aria-hidden="true">VS</div>
            <label className="field">
              Competitor B
              <span className="input-wrap">
                <Search size={16} />
                <input
                  value={brandB}
                  onChange={(e) => setBrandB(e.target.value)}
                  placeholder="e.g. Alo Yoga"
                  required
                />
              </span>
            </label>
          </div>
          <div className="form-foot">
            <span className="sample-hint">
              <span className="status-dot" />
              Live API + Decision Model scoring
            </span>
            <Button variant="lime" type="submit" disabled={loading}>
              {loading ? <LoaderCircle size={15} className="spin" /> : <Play size={15} fill="currentColor" />}
              {loading ? "Comparing…" : "Compare Now"}
            </Button>
          </div>
        </form>
      </section>

      {statsA && statsB && (
        <section className="highlights">
          <div className="compare-grid">
            {[statsA, statsB].map((st, idx) => {
              const other = idx === 0 ? statsB : statsA
              const hookLead = st.avgHook >= other.avgHook
              return (
                <article key={st.brand} className="panel scan-summary">
                  <div className="panel-title">
                    <h2>{st.brand}</h2>
                    {hookLead && (
                      <span className="win-tag">
                        <Trophy size={12} /> Hook Leader
                      </span>
                    )}
                  </div>
                  <p className="muted" style={{ marginTop: "4px" }}>
                    {st.total} ads analyzed · {st.source}
                  </p>
                  <div className="score-row" style={{ marginTop: "14px" }}>
                    <div>
                      <span>Avg Hook Score</span>
                      <strong>
                        {st.avgHook}
                        <small>/100</small>
                      </strong>
                    </div>
                    <div>
                      <span>Evergreen Winners</span>
                      <strong>
                        {st.winners}
                        <small>60d+</small>
                      </strong>
                    </div>
                  </div>
                  <dl className="detail-facts" style={{ marginTop: "14px" }}>
                    <div>
                      <dt>Offer ads</dt>
                      <dd>{st.offerPct}%</dd>
                    </div>
                    <div>
                      <dt>Promo / Discount ads</dt>
                      <dd>{st.promoPct}%</dd>
                    </div>
                    <div>
                      <dt>Problem–Solution ads</dt>
                      <dd>{st.problemPct}%</dd>
                    </div>
                    <div>
                      <dt>Top CTA</dt>
                      <dd>{st.topCta}</dd>
                    </div>
                  </dl>
                </article>
              )
            })}
          </div>
        </section>
      )}
    </>
  )
}
