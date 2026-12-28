"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import {
  Activity,
  CalendarDays,
  ChevronDown,
  Film,
  Layers3,
  RotateCcw,
  Sparkles,
  Trophy,
} from "lucide-react"
import { CreativeCard } from "./creative-card"
import { DeepDive } from "./deep-dive"
import { useWorkspace } from "./workspace"
import { Button } from "./ui/button"
import { adsFor, sortAds, stats } from "@/lib/fixtures"
import {
  categories,
  dateLabel,
  platformLabel,
  stageIndex,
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
    : runs.find((r) => stageIndex(r, now) === 4)
  if (!loaded) return <p role="status">Loading creative library…</p>
  if (!run || stageIndex(run, now) < 4)
    return (
      <section className="panel empty">
        <h1>{run ? "Scan in progress" : "Scan unavailable"}</h1>
        <p>
          {run
            ? "The sample results will appear after the final stage."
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
  const [sort, setSort] = useState<SortKey>("longevity")
  const ads = adsFor(run)
  const kpi = stats(ads)
  const selected = ads.find((a) => a.id === adId)
  const filtered = sortAds(
    ads.filter((a) => bucket === "All" || a.category === bucket),
    sort,
  )
  const metrics = [
    {
      label: "Total active ads",
      value: String(kpi.active),
      note: ads.length + " creatives observed",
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
      note: "Across active sample ads",
      icon: Sparkles,
    },
    {
      label: "Longest-running ad",
      value: String(kpi.longest),
      unit: "days",
      note: "Longest active placement",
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
            <span className="tiny-line" /> SCAN RESULTS
          </div>
          <h1>Ad overview</h1>
          <p>
            {run.brand} <span className="sep">/</span> {run.country}{" "}
            <span className="sep">/</span> {platformLabel(run.platform)}{" "}
            <span className="sep">/</span> {dateLabel(run.createdAt)}
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href={"/pipeline?run=" + run.id}>
            <Activity size={15} />
            View pipeline
          </Link>
        </Button>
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
              Creative library <span className="count">{ads.length}</span>
            </h2>
            <p>
              Explore ad categories and compare creative performance signals.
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
            <h3>No creatives in this category</h3>
            <p>This sample scan has no ads in {bucket}.</p>
            <Button variant="outline" onClick={() => setBucket("All")}>
              <RotateCcw size={15} />
              Show all creatives
            </Button>
          </div>
        )}
        <p className="winner-note">
          <Trophy size={15} /> Winner marks an active ad observed for at least
          60 days. ROAS is unavailable from the ad library.
        </p>
      </section>
      <DeepDive ad={selected} run={run} onClose={() => show(null)} />
    </>
  )
}
