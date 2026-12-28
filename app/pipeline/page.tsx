import { Suspense } from "react"
import { Pipeline } from "@/components/pipeline"

export default function PipelinePage() {
  return (
    <Suspense fallback={<p role="status">Loading scan…</p>}>
      <Pipeline />
    </Suspense>
  )
}
