"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import {
  Activity,
  CalendarDays,
  ChevronDown,
  Database,
  Download,
  Film,
  Flame,
  Layers3,
  RotateCcw,
  Sparkles,
  Trophy,
} from "lucide-react"
import { CreativeCard } from "./creative-card"
import { DeepDive } from "./deep-dive"
import { useWorkspace } from "./workspace"
import { Button } from "./ui/button"
import { creativeToCSV } from "@/lib/decision-engine"
import { adsFor, sortAds, stats } from "@/lib/fixtures"
import {
  categories,
  dateLabel,
  isScaling,
  isWinner,
  platformLabel,
  sourceLabel,
  stageIndex,
  type AlertFilter,
  type Category,
  type Scan,
  type SortKey,
} from "@/lib/model"

export function Overview() {
  const { runs, now, loaded } = useWorkspace()
  const params = useSearchParams()
  const id = params.get("run")
  const run = id
    ? runs.find((r) => r.id === id)
    : runs.find((r) => r.status !== "failed" && stageIndex(r, now) === 4)
  if (!loaded) return <p role="status">Loading creative library…</p>
  if (!run || stageIndex(run, now) < 4 || run.status === "failed")
    return (
      <section className="panel empty">
        <h1>{run?.status === "failed" ? "Scan failed" : run ? "Scan in progress" : "Scan unavailable"}</h1>
        <p>
          {run?.status === "failed"
            ? run.errorMessage || "This scan could not be completed."
            : run
              ? "Results will appear as soon as the live scrape and scoring stages complete."
              : "This scan is not in this browser’s history."}
        </p>
        <Button asChild>
          <Link href={run ? "/pipeline?run=" + run.id : "/"}>
            {run ? "View pipeline" : "Open workspace"}
          </Link>
        </Button>
      </section>
    )
  return <Results key={run.id} run={run} adId={params.get("ad")} />
}

function Results({ run, adId }: { run: Scan; adId: string | null }) {
  const router = useRouter()
  const [bucket, setBucket] = useState<Category | "All">("All")
  const [alertFilter, setAlertFilter] = useState<AlertFilter>("all")
  const [sort, setSort] = useState<SortKey>("longevity")

  const ads = adsFor(run)
  const kpi = stats(ads)
  const winnersCount = ads.filter(isWinner).length
  const scalingCount = ads.filter(isScaling).length
  const selected = ads.find((a) => a.id === adId)

  const filtered = sortAds(
    ads.filter((a) => {
      if (bucket !== "All" && a.category !== bucket) return false
      if (alertFilter === "winner") return isWinner(a)
      if (alertFilter === "scaling") return isScaling(a)
      if (alertFilter === "active") return a.active
      return true
    }),
    sort,
  )

  function exportCSV() {
    const targetAds = filtered.length > 0 ? filtered : ads
    if (targetAds.length === 0) return
    const csv = creativeToCSV(targetAds)
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    const slug = run.brand.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 32) || "brand"
    a.download = `signaldesk-${slug}-ads.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const metrics = [
    {
      label: "Total active ads",
      value: String(kpi.active),
      note: `${winnersCount} Winners · ${scalingCount} Scaling`,
      icon: Layers3,
    },
    {
      label: "Video / static split",
      value: kpi.videoPct + "% / " + kpi.staticPct + "%",
      note: "Active ads · carousels count as static",
      icon: Film,
    },
    {
      label: "Average hook score",
      value: kpi.average,
      unit: "/ 10",
      note: "Decision Model score across active ads",
      icon: Sparkles,
    },
    {
      label: "Longest-running ad",
      value: String(kpi.longest),
      unit: "days",
      note: "Longest active placement observed",
      icon: CalendarDays,
    },
  ]

  const base = "/overview?run=" + encodeURIComponent(run.id)
  function show(id: string | null) {
    router.replace(base + (id ? "&ad=" + encodeURIComponent(id) : ""), {
      scroll: false,
    })
  }

  return (
    <>
      <div className="section-heading overview-heading">
        <div>
          <div className="eyebrow">
            <span className="tiny-line" /> SCAN RESULTS · {sourceLabel(run.source).toUpperCase()}
          </div>
          <h1>Ad overview</h1>
          <p>
            {run.brand} <span className="sep">/</span> {run.country}{" "}
            <span className="sep">/</span> {platformLabel(run.platform)}{" "}
            <span className="sep">/</span> {dateLabel(run.createdAt)}
            {run.supabaseSaved && (
              <>
                {" "}
                <span className="sep">/</span>{" "}
                <span className="inline-saved">
                  <Database size={12} /> Saved to Supabase
                </span>
              </>
            )}
          </p>
        </div>
        <div className="header-actions">
          <Button variant="lime" onClick={exportCSV} disabled={ads.length === 0}>
            <Download size={15} />
            Export CSV ({filtered.length})
          </Button>
          <Button asChild variant="outline">
            <Link href={"/pipeline?run=" + run.id}>
              <Activity size={15} />
              View pipeline
            </Link>
          </Button>
        </div>
      </div>

      <div className="kpi-grid">
        {metrics.map(({ label, value, unit, note, icon: Icon }) => (
          <section className="panel kpi" key={label}>
            <span>
              <Icon size={16} />
              {label}
            </span>
            <strong>
              {value} <small>{unit}</small>
            </strong>
            <p>{note}</p>
          </section>
        ))}
      </div>

      <section className="highlights">
        <div className="section-heading">
          <div>
            <h2>
              Creative library <span className="count">{filtered.length}</span>
            </h2>
            <p>
              Filter by Decision Model category or Winner/Scaling alerts and inspect hooks.
            </p>
          </div>
          <label className="sort">
            <span>Sort by</span>
            <span className="select-wrap">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
              >
                <option value="longevity">Days active</option>
                <option value="hook">Hook score</option>
                <option value="newest">Newest first</option>
              </select>
              <ChevronDown size={14} />
            </span>
          </label>
        </div>

        <div className="status-pills" role="group" aria-label="Longevity alerts">
          <button
            type="button"
            aria-pressed={alertFilter === "all"}
            onClick={() => setAlertFilter("all")}
          >
            All ads ({ads.length})
          </button>
          <button
            type="button"
            aria-pressed={alertFilter === "winner"}
            onClick={() => setAlertFilter("winner")}
          >
            <Trophy size={13} /> Evergreen Winners 60d+ ({winnersCount})
          </button>
          <button
            type="button"
            aria-pressed={alertFilter === "scaling"}
            onClick={() => setAlertFilter("scaling")}
          >
            <Flame size={13} /> Scaling 21–59d ({scalingCount})
          </button>
          <button
            type="button"
            aria-pressed={alertFilter === "active"}
            onClick={() => setAlertFilter("active")}
          >
            Active only ({kpi.active})
          </button>
        </div>

        <div className="filters" role="group" aria-label="Category buckets">
          {(["All", ...categories] as const).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={bucket === c}
              onClick={() => setBucket(c)}
            >
              {c}
            </button>
          ))}
        </div>

        {adId && !selected && (
          <p role="status" className="notice">
            This creative is unavailable for the selected scan.
          </p>
        )}

        {filtered.length ? (
          <div className="creative-grid">
            {filtered.map((ad) => (
              <CreativeCard key={ad.id} ad={ad} onOpen={() => show(ad.id)} />
            ))}
          </div>
        ) : (
          <div className="panel empty">
            <Layers3 />
            <h3>No creatives match these filters</h3>
            <p>Try resetting the category or Winner/Scaling alert filter.</p>
            <Button
              variant="outline"
              onClick={() => {
                setBucket("All")
                setAlertFilter("all")
              }}
            >
              <RotateCcw size={15} />
              Reset filters
            </Button>
          </div>
        )}

        <p className="winner-note">
          <Trophy size={15} /> Evergreen Winner = active 60+ days · Scaling = active 21–59 days. Binary flags show Offer / Promo / Problem–Solution detection.
        </p>
      </section>
      <DeepDive ad={selected} run={run} onClose={() => show(null)} />
    </>
  )
}
