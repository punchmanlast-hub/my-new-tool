"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Activity,
  AudioLines,
  ChevronDown,
  Clock3,
  Globe2,
  Layers,
  Play,
  Radar,
  Search,
  SlidersHorizontal,
} from "lucide-react"
import { Button } from "./ui/button"
import { CreativeCard } from "./creative-card"
import { adsFor, sortAds } from "@/lib/fixtures"
import {
  countries,
  dateLabel,
  parseTarget,
  platformLabel,
  stageIndex,
  type AdLimit,
  type Country,
  type Platform,
} from "@/lib/model"
import { useWorkspace } from "./workspace"

export function ScanWorkspace() {
  const { runs, now, start, loaded } = useWorkspace()
  const router = useRouter()
  const [target, setTarget] = useState("")
  const [country, setCountry] = useState<Country>("US")
  const [platform, setPlatform] = useState<Platform>("both")
  const [limit, setLimit] = useState<AdLimit>(50)
  const [error, setError] = useState("")
  const [expanded, setExpanded] = useState(false)
  const [starting, setStarting] = useState(false)
  const completed = runs.find((run) => run.status !== "failed" && stageIndex(run, now) === 4) ?? runs[0]
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (starting || !loaded) return
    let parsed
    try {
      parsed = parseTarget(target)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Check your scan target.")
      return
    }
    if (
      parsed.sourcePlatform &&
      platform !== "both" &&
      platform !== parsed.sourcePlatform
    ) {
      setError("Select the platform that matches this ad library link.")
      return
    }
    setError("")
    setStarting(true)
    const { sourcePlatform, ...source } = parsed
    const run = start({
      ...source,
      country,
      platform: sourcePlatform ?? platform,
      limit,
    })
    router.push("/pipeline?run=" + run.id)
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <span className="tiny-line" /> AD INTELLIGENCE
          </div>
          <h1>Scan workspace</h1>
          <p>
            Research a competitor’s ads and find the creative worth a closer
            look.
          </p>
        </div>
      </div>
      <div className="scan-grid">
        <section className="panel scan-panel" aria-labelledby="new-scan">
          <div className="scan-head">
            <div className="scan-icon">
              <Radar size={25} />
            </div>
            <div>
              <h2 id="new-scan">New competitor scan</h2>
              <p>Choose a source and set your scan parameters.</p>
            </div>
            <div className="scope-art" aria-hidden="true">
              <i />
              <i />
              <i />
              <span />
            </div>
          </div>
          <form onSubmit={submit} className="scan-form" noValidate>
            <label className="field">
              Brand name or ad library link
              <span className="input-wrap">
                <Search size={17} />
                <input
                  maxLength={2048}
                  value={target}
                  onChange={(e) => {
                    setTarget(e.target.value)
                    setError("")
                  }}
                  placeholder="e.g. Roam Supply or an ad library URL"
                  aria-invalid={!!error}
                  aria-describedby={error ? "scan-error" : undefined}
                  required
                />
              </span>
            </label>
            <div className="form-controls">
              <label className="field">
                Country
                <span className="select-wrap">
                  <Globe2 size={15} />
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value as Country)}
                  >
                    {Object.entries(countries).map(([code, name]) => (
                      <option value={code} key={code}>
                        {name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={14} />
                </span>
              </label>
              <fieldset className="field platform-field">
                <legend>Platform</legend>
                <div className="segment">
                  {(["meta", "google", "both"] as const).map((p) => (
                    <label key={p}>
                      <input
                        type="radio"
                        name="platform"
                        value={p}
                        checked={platform === p}
                        onChange={() => setPlatform(p)}
                      />
                      <span>{p === "both" ? "Both" : platformLabel(p)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="field">
                Ad limit
                <span className="select-wrap">
                  <select
                    value={limit}
                    onChange={(e) =>
                      setLimit(Number(e.target.value) as AdLimit)
                    }
                  >
                    {[50, 100, 250].map((n) => (
                      <option key={n} value={n}>
                        {n} ads
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={14} />
                </span>
              </label>
            </div>
            {error && (
              <p className="error" role="alert" id="scan-error">
                {error}
              </p>
            )}
            <div className="form-foot">
              <span className="sample-hint">
                <span className="status-dot" />
                Live API + 24h Supabase cache
              </span>
              <Button
                variant="lime"
                type="submit"
                disabled={!loaded || starting}
              >
                <Play size={15} fill="currentColor" />
                {starting ? "Starting…" : "Start Ad Scan"}
              </Button>
            </div>
          </form>
        </section>
        <section className="panel history" aria-labelledby="history-title">
          <div className="panel-title">
            <span className="icon-square">
              <Clock3 size={18} />
            </span>
            <h2 id="history-title">Scan history</h2>
            <span className="count">{runs.length}</span>
          </div>
          <ul>
            {(expanded ? runs : runs.slice(0, 3)).map((run) => {
              const done = stageIndex(run, now) === 4
              return (
                <li key={run.id}>
                  <Link
                    href={`/${done ? "overview" : "pipeline"}?run=${run.id}`}
                  >
                    <span className={`history-symbol ${run.platform}`}>
                      {run.platform === "both" ? (
                        <Layers size={17} />
                      ) : run.platform === "meta" ? (
                        <AudioLines size={17} />
                      ) : (
                        <Activity size={17} />
                      )}
                    </span>
                    <span className="history-text">
                      <strong>{run.brand}</strong>
                      <small>
                        {run.country} · {platformLabel(run.platform)}
                      </small>
                      <time>{dateLabel(run.createdAt)}</time>
                    </span>
                    <span className={done ? "done" : "running"}>
                      {done ? "Ready" : "Running"}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
          {runs.length > 3 && (
            <button
              className="text-action"
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? "Show recent scans" : "Show all scans"}
            </button>
          )}
        </section>
      </div>
      <section className="highlights">
        <div className="section-heading">
          <div>
            <div className="eyebrow">
              <span className="tiny-line" /> CREATIVE LIBRARY
            </div>
            <h2>Creative highlights</h2>
            <p>Longest-running examples from the latest completed scan.</p>
          </div>
          <Button asChild variant="outline">
            <Link href={"/overview?run=" + completed.id}>
              <SlidersHorizontal size={15} />
              View overview
            </Link>
          </Button>
        </div>
        <div className="creative-grid">
          {sortAds(adsFor(completed), "longevity")
            .slice(0, 3)
            .map((ad) => (
              <CreativeCard
                key={ad.id}
                ad={ad}
                href={`/overview?run=${completed.id}&ad=${ad.id}`}
              />
            ))}
        </div>
      </section>
    </>
  )
}
