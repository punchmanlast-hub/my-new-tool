"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Activity,
  AppWindow,
  AudioLines,
  ChevronRight,
  FlaskConical,
  Layers3,
  ScanLine,
  UploadCloud,
  ArrowLeftRight,
} from "lucide-react"
import { useWorkspace } from "./workspace"

const navigation = [
  { href: "/", label: "Scan workspace", icon: ScanLine },
  { href: "/pipeline", label: "Scan pipeline", icon: Activity },
  { href: "/overview", label: "Ad overview", icon: Layers3 },
  { href: "/import", label: "Free import", icon: UploadCloud },
  { href: "/compare", label: "Compare brands", icon: ArrowLeftRight },
]
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname().replace(/\/+$/, "") || "/"
  const current = navigation.find((item) => item.href === path) ?? navigation[0]
  const { storageWarning } = useWorkspace()
  return (
    <div className="shell">
      <a className="skip" href="#main-content">
        Skip to content
      </a>
      <aside className="rail">
        <Link href="/" className="brandmark" aria-label="Signaldesk home">
          <span className="brand-icon">
            <AudioLines strokeWidth={2.8} size={23} />
          </span>
          Signaldesk
        </Link>
        <div className="nav-caption">WORKSPACE</div>
        <nav aria-label="Workspace navigation">
          {navigation.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
              className="nav-item"
            >
              <Icon size={18} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="rail-foot">
          <span className="avatar">AV</span>
          <div>
            <strong>Avantex</strong>
            <small>Local workspace</small>
          </div>
        </div>
      </aside>
      <div className="work">
        <header className="topbar">
          <div className="crumb">
            <AppWindow size={16} />
            <span>Workspace</span>
            <ChevronRight size={13} />
            <b>{current.label}</b>
          </div>
          <span className="sample-label">
            <FlaskConical size={14} />
            Phase 3 • Live Free Stack
          </span>
        </header>
        <main id="main-content" className="main">
          {storageWarning && (
            <div className="notice" role="status">
              Browser storage is unavailable. Your scan can be viewed in this
              session.
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  )
}
