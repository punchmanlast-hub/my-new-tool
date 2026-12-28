"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  Activity,
  Check,
  CheckCheck,
  CircleDashed,
  LoaderCircle,
} from "lucide-react"
import { useWorkspace } from "./workspace"
import { Button } from "./ui/button"
import { adsFor } from "@/lib/fixtures"
import { countries, platformLabel, stageIndex, stages } from "@/lib/model"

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
  const step = stageIndex(run, now)
  const done = step === 4
  const percent = step * 25
  return (
    <>
      <div className="page-heading">
        <div className="eyebrow">
          <span className="tiny-line" /> SCAN ACTIVITY
        </div>
        <h1>Scan pipeline</h1>
        <p>Follow each stage of the local sample run.</p>
      </div>
      <div className="pipeline-grid">
        <section className="panel pipeline-card">
          <div className="panel-title">
            <span className="icon-square">
              <Activity size={18} />
            </span>
            <h2>Pipeline progress</h2>
            <span className={done ? "done" : "running"}>
              {done ? "Ready" : "Running"}
            </span>
          </div>
          <div className="progress-heading">
            <strong>{done ? "Scan complete" : stages[step].title}</strong>
            <b>{percent}%</b>
          </div>
          <progress
            max={100}
            value={percent}
            aria-label="Sample pipeline progress"
          />
          <ol className="steps">
            {stages.map((s, i) => (
              <li
                key={s.title}
                className={
                  i < step || done ? "complete" : i === step ? "current" : ""
                }
                aria-current={!done && i === step ? "step" : undefined}
              >
                <span className="step-icon">
                  {i < step || done ? (
                    <Check size={17} />
                  ) : i === step ? (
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
            {done ? "Sample scan ready." : stages[step].title}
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
              ["Data source", "Bundled samples"],
              ...(done ? [["Results", adsFor(run).length + " creatives"]] : []),
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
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
          ) : (
            <p className="muted">
              Your overview opens for review when the sample stages finish.
            </p>
          )}
        </aside>
      </div>
    </>
  )
}
