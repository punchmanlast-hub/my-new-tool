"use client"

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"
import { seedRuns } from "@/lib/fixtures"
import {
  countries,
  stageIndex,
  type Creative,
  type Scan,
  type ScanInput,
  type ScanSource,
} from "@/lib/model"

const keyPrefix = "signaldesk.phase3.run."
const legacyPrefix = "signaldesk.phase1.run."

function valid(value: unknown): value is Scan {
  if (!value || typeof value !== "object") return false
  const r = value as Partial<Scan>
  return (
    typeof r.id === "string" &&
    typeof r.brand === "string" &&
    !!r.brand.trim() &&
    typeof r.country === "string" &&
    Object.hasOwn(countries, r.country) &&
    ["both", "meta", "google"].includes(r.platform ?? "") &&
    [50, 100, 250].includes(r.limit ?? 0) &&
    typeof r.createdAt === "number" &&
    Number.isFinite(r.createdAt) &&
    (r.sourceUrl === undefined || typeof r.sourceUrl === "string")
  )
}

function persistRun(run: Scan, onWarn: () => void) {
  try {
    localStorage.setItem(keyPrefix + run.id, JSON.stringify(run))
  } catch {
    onWarn()
  }
}

function readRuns() {
  const runs: Scan[] = []
  const seen = new Set<string>()
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(keyPrefix) && !key.startsWith(legacyPrefix)) continue
    try {
      const run: unknown = JSON.parse(localStorage.getItem(key) ?? "null")
      if (
        valid(run) &&
        !seen.has(run.id) &&
        !seedRuns.some((s) => s.id === run.id)
      ) {
        seen.add(run.id)
        runs.push(run)
      }
    } catch {
      /* Skip damaged record */
    }
  }
  return [...runs.sort((a, b) => b.createdAt - a.createdAt), ...seedRuns]
}

interface WorkspaceState {
  runs: Scan[]
  now: number
  loaded: boolean
  storageWarning: boolean
  start: (input: ScanInput) => Scan
}

const Workspace = createContext<WorkspaceState | null>(null)

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [runs, setRuns] = useState(seedRuns)
  const [now, setNow] = useState(seedRuns[0].createdAt + 10000)
  const [loaded, setLoaded] = useState(false)
  const [storageWarning, setStorageWarning] = useState(false)

  useEffect(() => {
    const sync = () => {
      try {
        setRuns(readRuns())
      } catch {
        setStorageWarning(true)
      }
      setNow(Date.now())
    }
    sync()
    setLoaded(true)
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key.startsWith(keyPrefix) || e.key.startsWith(legacyPrefix)) sync()
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])

  const running = runs.some((run) => run.status === "running" || stageIndex(run, now) < 4)
  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setNow(Date.now()), 300)
    return () => window.clearInterval(id)
  }, [running])

  function updateRun(runId: string, updater: (prev: Scan) => Scan) {
    setRuns((previous) =>
      previous.map((item) => {
        if (item.id !== runId) return item
        const next = updater(item)
        persistRun(next, () => setStorageWarning(true))
        return next
      }),
    )
    setNow(Date.now())
  }

  function start(input: ScanInput) {
    const createdAt = Date.now()
    const run: Scan = {
      ...input,
      id: crypto.randomUUID(),
      createdAt,
      status: "running",
    }
    persistRun(run, () => setStorageWarning(true))
    setRuns((previous) => [run, ...previous])
    setNow(createdAt)

    // Trigger live backend scrape + Decision Model + Supabase auto-save
    fetch("/api/scrape", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brand: input.brand,
        sourceUrl: input.sourceUrl,
        country: input.country,
        platform: input.platform,
        limit: input.limit,
      }),
    })
      .then(async (res) => {
        const data = (await res.json()) as {
          ads?: Creative[]
          source?: ScanSource
          supabaseSaved?: boolean
          error?: string
        }
        if (!res.ok) {
          throw new Error(data.error || `Scrape failed (${res.status})`)
        }
        updateRun(run.id, (prev) => ({
          ...prev,
          status: "done",
          completedAt: Date.now(),
          source: data.source || "demo-fallback",
          supabaseSaved: Boolean(data.supabaseSaved),
          ads: Array.isArray(data.ads) ? data.ads : [],
        }))
      })
      .catch((err) => {
        updateRun(run.id, (prev) => ({
          ...prev,
          status: "failed",
          completedAt: Date.now(),
          errorMessage: err instanceof Error ? err.message : "Live scan failed.",
        }))
      })

    return run
  }

  return (
    <Workspace.Provider value={{ runs, now, loaded, start, storageWarning }}>
      {children}
    </Workspace.Provider>
  )
}

export function useWorkspace() {
  const context = useContext(Workspace)
  if (!context) throw new Error("WorkspaceProvider is required")
  return context
}
