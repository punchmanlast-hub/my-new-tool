"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCheck,
  CircleDashed,
  Database,
  LoaderCircle,
} from "lucide-react"
import { useWorkspace } from "./workspace"
import { Button } from "./ui/button"
import { adsFor } from "@/lib/fixtures"
import {
  countries,
  platformLabel,
  sourceLabel,
  stageIndex,
  stages,
} from "@/lib/model"

export function Pipeline() {
  const params = useSearchParams()
  const { runs, now, loaded } = useWorkspace()
  const id = params.get("run")
  const run = id ? runs.find((r) => r.id === id) : runs[0]
  if (!loaded) return <p role="status">Loading scan…</p>
  if (!run)
    return (
      <div className="panel empty">
        <h1>Scan unavailable</h1>
        <p>This scan is not in this browser’s history.</p>
        <Button asChild>
          <Link href="/">Open workspace</Link>
        </Button>
      </div>
    )
  const failed = run.status === "failed"
  const step = stageIndex(run, now)
  const done = !failed && (run.status === "done" || step === 4)
  const percent = failed ? 100 : done ? 100 : Math.min(90, (step + 1) * 20)

  return (
    <>
      <div className="page-heading">
        <div className="eyebrow">
          <span className="tiny-line" /> SCAN ACTIVITY
        </div>
        <h1>Scan pipeline</h1>
        <p>Live scrape, Decision Model classification, and Supabase auto-save status.</p>
      </div>
      <div className="pipeline-grid">
        <section className="panel pipeline-card">
          <div className="panel-title">
            <span className="icon-square">
              <Activity size={18} />
            </span>
            <h2>Pipeline progress</h2>
            <span className={failed ? "failed-pill" : done ? "done" : "running"}>
              {failed ? "Failed" : done ? "Ready" : "Running"}
            </span>
          </div>
          <div className="progress-heading">
            <strong>
              {failed
                ? "Scan encountered an error"
                : done
                  ? "Scan complete"
                  : stages[step].title}
            </strong>
            <b>{percent}%</b>
          </div>
          <progress
            max={100}
            value={percent}
            aria-label="Scan pipeline progress"
          />
          {failed && (
            <div className="notice" role="alert" style={{ marginTop: "16px" }}>
              <strong style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                <AlertTriangle size={15} /> {run.errorMessage || "Could not complete live scrape."}
              </strong>
              <p style={{ marginTop: "4px" }}>
                You can retry from Scan workspace or use <strong>Free import</strong> to paste ad copy directly with 0 credits.
              </p>
            </div>
          )}
          <ol className="steps">
            {stages.map((s, i) => (
              <li
                key={s.title}
                className={
                  failed
                    ? ""
                    : i < step || done
                      ? "complete"
                      : i === step
                        ? "current"
                        : ""
                }
                aria-current={!done && !failed && i === step ? "step" : undefined}
              >
                <span className="step-icon">
                  {!failed && (i < step || done) ? (
                    <Check size={17} />
                  ) : !failed && i === step ? (
                    <LoaderCircle size={17} className="spin" />
                  ) : (
                    <CircleDashed size={16} />
                  )}
                </span>
                <div>
                  <strong>{s.title}</strong>
                  <p>{s.detail}</p>
                </div>
              </li>
            ))}
          </ol>
          <div aria-live="polite" className="sr-only">
            {failed ? "Scan failed." : done ? "Scan ready." : stages[step].title}
          </div>
        </section>
        <aside className="panel scan-summary">
          <div className="eyebrow">SCAN DETAILS</div>
          <h2>{run.brand}</h2>
          <dl>
            {[
              ["Country", countries[run.country]],
              ["Platform", platformLabel(run.platform)],
              ["Requested limit", run.limit + " ads"],
              ["Data source", sourceLabel(run.source)],
              ...(done ? [["Results", adsFor(run).length + " creatives"]] : []),
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          {run.supabaseSaved && (
            <p className="supabase-badge">
              <Database size={14} /> Saved to Supabase (24h cache active)
            </p>
          )}
          {run.sourceUrl && (
            <p className="target-url">
              Requested library link
              <br />
              {run.sourceUrl}
            </p>
          )}
          {done ? (
            <Button asChild variant="lime">
              <Link href={"/overview?run=" + run.id}>
                <CheckCheck size={16} />
                Open ad overview
              </Link>
            </Button>
          ) : failed ? (
            <Button asChild variant="outline">
              <Link href="/">Back to Scan workspace</Link>
            </Button>
          ) : (
            <p className="muted">
              Fetching live ads and scoring hooks, offers, and CTAs…
            </p>
          )}
        </aside>
      </div>
    </>
  )
}
