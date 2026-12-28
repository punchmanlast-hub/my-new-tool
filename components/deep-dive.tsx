"use client"

import { useRef, useState, type FormEvent } from "react"
import { CalendarDays, ChevronLeft, ChevronRight, LoaderCircle, Sparkles } from "lucide-react"
import { Artwork } from "./creative-card"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "./ui/sheet"
import { Button } from "./ui/button"
import { gradeCta, inferBinaryFlags } from "@/lib/decision-engine"
import {
  dateLabel,
  formatLabel,
  platformLabel,
  startDate,
  type Creative,
  type Scan,
} from "@/lib/model"

function Media({ ad }: { ad: Creative }) {
  const [frame, setFrame] = useState(0)
  if (ad.video)
    return (
      <video
        className="video"
        controls
        playsInline
        preload="metadata"
        poster={`/creatives/${ad.poster}.webp`}
        aria-label={`Motion creative: ${ad.title}`}
      >
        <source src={`/creatives/${ad.video}.mp4`} type="video/mp4" />
        Your browser cannot play this video.
      </video>
    )
  return (
    <div>
      <Artwork ad={ad} full poster={ad.slides?.[frame] ?? ad.poster} />
      {ad.slides && (
        <div className="slide-controls">
          <button
            type="button"
            aria-label="Previous image"
            disabled={frame === 0}
            onClick={() => setFrame(frame - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          <span aria-live="polite">
            Image {frame + 1} of {ad.slides.length}
          </span>
          <button
            aria-label="Next image"
            disabled={frame === ad.slides.length - 1}
            onClick={() => setFrame(frame + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  )
}

interface AdaptVariation {
  angle: string
  hook: string
  body: string
  cta: string
}

function Adaptation({ ad, competitorBrand }: { ad: Creative; competitorBrand: string }) {
  const [brand, setBrand] = useState("")
  const [loading, setLoading] = useState(false)
  const [source, setSource] = useState("")
  const [note, setNote] = useState("")
  const [variations, setVariations] = useState<AdaptVariation[]>([])
  const [targetName, setTargetName] = useState("")

  async function adapt(e: FormEvent) {
    e.preventDefault()
    const trimmed = brand.trim()
    if (!trimmed || loading) return
    setLoading(true)
    setNote("")
    try {
      const res = await fetch("/api/adapt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userBrand: trimmed,
          competitorBrand,
          ad: {
            title: ad.title,
            hook: ad.hook,
            copy: ad.copy,
            offer: ad.offer,
            cta: ad.cta,
            category: ad.category,
            platform: ad.platform,
            format: ad.format,
          },
        }),
      })
      const data = (await res.json()) as {
        variations?: AdaptVariation[]
        source?: string
        note?: string
      }
      setTargetName(trimmed)
      setSource(data.source === "gemini-free-tier" ? "Gemini Free Tier AI" : "Smart Template Engine")
      setNote(data.note || "")
      setVariations(Array.isArray(data.variations) ? data.variations : [])
    } catch {
      setNote("Could not reach adaptation API. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="adapt">
      <div className="panel-title">
        <Sparkles size={17} />
        <h3>Adapt for My Brand (Gemini AI)</h3>
      </div>
      <p>Generate 3 ready-to-test hooks, ad copy angles, and CTAs tailored for your brand.</p>
      <form onSubmit={adapt}>
        <label className="field">
          Your brand name
          <input
            value={brand}
            required
            maxLength={80}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="e.g. Apex Gear"
          />
        </label>
        <Button type="submit" variant="lime" disabled={!brand.trim() || loading}>
          {loading ? <LoaderCircle size={15} className="spin" /> : <Sparkles size={15} />}
          {loading ? "Generating…" : "Adapt for My Brand"}
        </Button>
      </form>
      {note && <p className="small-muted" style={{ marginTop: "10px" }}>{note}</p>}
      {variations.length > 0 && (
        <div className="adapt-results" aria-live="polite">
          <div className="adapt-meta">
            <h4>Variations for {targetName}</h4>
            <span className="done">{source}</span>
          </div>
          <div className="adapt-grid">
            {variations.map((v, i) => (
              <div className="adapt-card" key={`${v.angle}-${i}`}>
                <span className="adapt-angle">{v.angle}</span>
                <strong>“{v.hook}”</strong>
                <p>{v.body}</p>
                <div className="cta-label">
                  CTA <b>{v.cta}</b>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

function Breakdown({ ad, run }: { ad: Creative; run: Scan }) {
  const risk = { low: "Low", med: "Medium", high: "High" }[ad.risk]
  const flags = ad.binaryFlags ?? inferBinaryFlags(`${ad.title} ${ad.hook} ${ad.copy} ${ad.offer}`)
  const hook100 = ad.hookScore100 ?? Math.round(ad.score * 10)
  const ctaGrade = ad.ctaGrade ?? gradeCta(ad.cta)

  return (
    <>
      <div className="sheet-heading">
        <div className="eyebrow">
          <span className="tiny-line" /> CREATIVE BREAKDOWN
        </div>
        <SheetTitle>{ad.title}</SheetTitle>
        <SheetDescription>
          {platformLabel(ad.platform)} · {ad.category} · {ad.brand || run.brand}
        </SheetDescription>
      </div>
      <div className="detail-grid">
        <section className="detail-media">
          <Media ad={ad} />
          <span className="active-days">
            <CalendarDays size={14} />
            {ad.active ? "Active for" : "Previously active for"} {ad.days} days
          </span>
          <p className="small-muted">Started {dateLabel(startDate(run, ad))}</p>
          <h3>Ad copy</h3>
          <p>{ad.copy}</p>
          <div className="cta-label">
            CTA <b>{ad.cta}</b> <span className="done">Grade {ctaGrade}</span>
          </div>
        </section>
        <section className="analysis">
          <h3>
            <Sparkles size={18} />
            Decision Model breakdown
          </h3>
          <div className="hook-box">
            <span>Hook</span>
            <blockquote>“{ad.hook}”</blockquote>
          </div>
          <div className="flag-row" style={{ marginTop: "10px" }}>
            <span className={flags.isOffer ? "flag-on" : "flag-off"}>Offer: {flags.isOffer}</span>
            <span className={flags.isPromo ? "flag-on" : "flag-off"}>Promo: {flags.isPromo}</span>
            <span className={flags.isProblemSolution ? "flag-on" : "flag-off"}>Problem–Solution: {flags.isProblemSolution}</span>
          </div>
          <div className="score-row">
            <div>
              <span>Hook score</span>
              <strong>
                {hook100}
                <small>/100</small>
              </strong>
            </div>
            <div>
              <span>Offer strength</span>
              <strong>
                {ad.strength.toFixed(1)}
                <small>/10</small>
              </strong>
            </div>
          </div>
          <dl className="detail-facts">
            {[
              ["Format", formatLabel(ad.format)],
              ["Durability", ad.durability],
              ["Claim risk", risk],
              ["CTA & Grade", `${ad.cta} (${ctaGrade})`],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <h4>Offer</h4>
          <p>{ad.offer}</p>
          <h4>Why it works</h4>
          <p>{ad.why}</p>
        </section>
      </div>
      <Adaptation ad={ad} competitorBrand={ad.brand || run.brand} />
    </>
  )
}

export function DeepDive({
  ad,
  run,
  onClose,
}: {
  ad?: Creative
  run: Scan
  onClose: () => void
}) {
  const lastId = useRef<string | null>(null)
  if (ad) lastId.current = ad.id
  return (
    <Sheet
      open={!!ad}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <SheetContent
        onCloseAutoFocus={(e) => {
          e.preventDefault()
          document
            .getElementById("open-" + lastId.current)
            ?.focus({ preventScroll: true })
        }}
      >
        {ad && <Breakdown key={ad.id} ad={ad} run={run} />}
      </SheetContent>
    </Sheet>
  )
}
