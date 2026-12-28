import { Suspense } from "react"
import { Overview } from "@/components/overview"

export default function OverviewPage() {
  return (
    <Suspense fallback={<p role="status">Loading creative library…</p>}>
      <Overview />
    </Suspense>
  )
}
