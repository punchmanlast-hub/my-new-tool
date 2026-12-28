"use client"

import { useRef, useState, type FormEvent } from "react"
import { CalendarDays, ChevronLeft, ChevronRight, Sparkles } from "lucide-react"
import { Artwork } from "./creative-card"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "./ui/sheet"
import { Button } from "./ui/button"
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
        aria-label={`Sample motion creative: ${ad.title}`}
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

const sampleHooks: Record<string, [string, string, string]> = {
  daypack: [
    "A whole workday in one bag.",
    "Less bulk on the morning commute.",
    "What do you actually carry to work?",
  ],
  ridge: [
    "Clock out. Step outside.",
    "One bag from station to summit.",
    "Your next weekend starts on this trail.",
  ],
  sling: [
    "Three essentials. One sling.",
    "Give your pockets a day off.",
    "One strap, two ways to wear it.",
  ],
  cubes: [
    "Build a kit that packs together.",
    "See the bundle, piece by piece.",
    "Pack for the trip in three steps.",
  ],
  studio: [
    "It started with this prototype.",
    "The detail we changed three times.",
    "Follow the stitch that holds it together.",
  ],
  tote: [
    "What fits in a commuter’s tote?",
    "Unpack a real workday.",
    "Which pocket gets the most use?",
  ],
}
function Adaptation({ ad }: { ad: Creative }) {
  const [brand, setBrand] = useState("")
  const [name, setName] = useState("")
  function adapt(e: FormEvent) {
    e.preventDefault()
    if (brand.trim()) setName(brand.trim())
  }
  return (
    <section className="adapt">
      <div className="panel-title">
        <Sparkles size={17} />
        <h3>Adapt for My Brand</h3>
      </div>
      <p>Try three sample concepts with your brand name.</p>
      <form onSubmit={adapt}>
        <label className="field">
          Your brand
          <input
            value={brand}
            required
            maxLength={80}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="Your brand name"
          />
        </label>
        <Button type="submit" variant="lime" disabled={!brand.trim()}>
          <Sparkles size={15} />
          Adapt for My Brand
        </Button>
      </form>
      {name && (
        <div className="adapt-results" aria-live="polite">
          <h4>Sample variations for {name}</h4>
          <ol>
            {ad.variations.map((line, i) => (
              <li key={line}>
                <strong>
                  {name} · {sampleHooks[ad.id][i]}
                </strong>
                <p>{line}</p>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  )
}
function Breakdown({ ad, run }: { ad: Creative; run: Scan }) {
  const risk = { low: "Low", med: "Medium", high: "High" }[ad.risk]
  return (
    <>
      <div className="sheet-heading">
        <div className="eyebrow">
          <span className="tiny-line" /> CREATIVE BREAKDOWN
        </div>
        <SheetTitle>{ad.title}</SheetTitle>
        <SheetDescription>
          {platformLabel(ad.platform)} · {ad.category} · Sample creative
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
            CTA <b>{ad.cta}</b>
          </div>
        </section>
        <section className="analysis">
          <h3>
            <Sparkles size={18} />
            AI breakdown
          </h3>
          <div className="hook-box">
            <span>Hook</span>
            <blockquote>“{ad.hook}”</blockquote>
          </div>
          <div className="score-row">
            <div>
              <span>Hook score</span>
              <strong>
                {ad.score.toFixed(1)}
                <small>/10</small>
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
              ["CTA", ad.cta],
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
      <Adaptation ad={ad} />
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
