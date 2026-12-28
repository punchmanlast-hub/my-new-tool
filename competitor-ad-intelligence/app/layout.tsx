import type { Metadata } from "next"
import { Shell } from "@/components/shell"
import { WorkspaceProvider } from "@/components/workspace"
import "./globals.css"

export const metadata: Metadata = {
  title: "Signaldesk | Ad intelligence",
  description: "A competitor ad research workspace.",
}
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <WorkspaceProvider>
          <Shell>{children}</Shell>
        </WorkspaceProvider>
      </body>
    </html>
  )
}
