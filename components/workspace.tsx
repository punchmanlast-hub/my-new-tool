"use client"

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"
import { seedRuns } from "@/lib/fixtures"
import { countries, stageIndex, type Scan, type ScanInput } from "@/lib/model"

const keyPrefix = "signaldesk.phase1.run."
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
function readRuns() {
  const runs: Scan[] = []
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(keyPrefix)) continue
    try {
      const run: unknown = JSON.parse(localStorage.getItem(key) ?? "null")
      if (
        valid(run) &&
        key === keyPrefix + run.id &&
        !seedRuns.some((s) => s.id === run.id)
      )
        runs.push(run)
    } catch {
      /* Skip a damaged record without hiding the rest of history. */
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
      if (e.key === null || e.key.startsWith(keyPrefix)) sync()
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])
  const running = runs.some((run) => stageIndex(run, now) < 4)
  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setNow(Date.now()), 300)
    return () => window.clearInterval(id)
  }, [running])
  function start(input: ScanInput) {
    const createdAt = Date.now()
    const run = { ...input, id: crypto.randomUUID(), createdAt }
    try {
      localStorage.setItem(keyPrefix + run.id, JSON.stringify(run))
    } catch {
      setStorageWarning(true)
    }
    setRuns((previous) => [run, ...previous])
    setNow(createdAt)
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
