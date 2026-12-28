"use client"

import { useState } from "react"
import { ChevronDown, Download, FileUp, Sparkles, Upload } from "lucide-react"
import { Button } from "./ui/button"
import { adsToCSV, classifyAndScoreAd, type RawAdInput, type ScoredAd } from "@/lib/decision-engine"

export function ManualImport() {
  const [brand, setBrand] = useState("")
  const [platform, setPlatform] = useState<"meta" | "google">("meta")
  const [format, setFormat] = useState<"video" | "image" | "carousel">("video")
  const [headline, setHeadline] = useState("")
  const [primaryText, setPrimaryText] = useState("")
  const [cta, setCta] = useState("Shop Now")
  const [results, setResults] = useState<ScoredAd[]>([])
  const [status, setStatus] = useState("")

  function analyzeSingle() {
    if (!primaryText.trim() && !headline.trim()) {
      setStatus("Please paste at least a headline or primary ad copy.")
      return
    }
    const scored = classifyAndScoreAd(
      {
        brand: brand || "Manual Brand",
        platform,
        format,
        headline,
        primaryText,
        cta,
      },
      results.length,
    )
    setResults((prev) => [scored, ...prev])
    setHeadline("")
    setPrimaryText("")
    setStatus("Scored instantly with the 0-cost Decision Model.")
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    try {
      let rawList: RawAdInput[] = []
      if (file.name.endsWith(".json")) {
        const parsed = JSON.parse(text)
        const arr = Array.isArray(parsed) ? parsed : [parsed]
        rawList = arr.map((item) => ({
          brand: item.brand || brand || "Imported Brand",
          platform: item.platform === "google" ? "google" : "meta",
          format: ["video", "image", "carousel"].includes(item.format) ? item.format : "image",
          headline: item.headline || item.title || "",
          primaryText: item.primaryText || item.body || item.copy || "",
          cta: item.cta || item.ctaText || "Learn More",
          daysActive: Number(item.daysActive || 14),
        }))
      } else {
        const lines = text.split(/\r?\n/).filter((l) => l.trim())
        const dataLines = lines.slice(1)
        rawList = dataLines.map((line) => {
          const cols = line.split(",").map((c) => c.replace(/^"|"$/g, "").trim())
          return {
            brand: brand || "CSV Brand",
            headline: cols[0] || "",
            primaryText: cols[1] || "",
            cta: cols[2] || "Learn More",
            platform: cols[3]?.toLowerCase() === "google" ? "google" : "meta",
            format: cols[4]?.toLowerCase() === "video" ? "video" : "image",
          }
        })
      }
      const scored = rawList.map((r, i) => classifyAndScoreAd(r, i))
      setResults((prev) => [...scored, ...prev])
      setStatus(`Imported & scored ${scored.length} ads (100% Free).`)
    } catch {
      setStatus("Could not parse file. Upload valid JSON or CSV (headline,primaryText,cta,platform,format).")
    }
  }

  function downloadCSV() {
    if (results.length === 0) return
    const csv = adsToCSV(results)
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `signaldesk-import-export-${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <div className="section-heading overview-heading">
        <div>
          <div className="eyebrow">
            <span className="tiny-line" /> ZERO-CREDIT BACKUP
          </div>
          <h1>Free ad import</h1>
          <p>
            Paste ads from Meta Ad Library or Google Transparency Center, or bulk upload JSON/CSV for instant Decision Model scoring.
          </p>
        </div>
        {results.length > 0 && (
          <Button variant="lime" onClick={downloadCSV}>
            <Download size={15} /> Export CSV ({results.length})
          </Button>
        )}
      </div>

      <div className="scan-grid">
        <section className="panel scan-panel">
          <div className="scan-head">
            <div className="scan-icon">
              <Sparkles size={22} />
            </div>
            <div>
              <h2>Paste single ad copy</h2>
              <p>Instant binary classification, Hook Score (0–100), and CTA grading.</p>
            </div>
            <div className="scope-art" aria-hidden="true">
              <i />
              <i />
              <i />
              <span />
            </div>
          </div>
          <div className="scan-form">
            <div className="form-controls">
              <label className="field">
                Brand
                <input
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. Gymshark"
                />
              </label>
              <label className="field">
                Platform
                <span className="select-wrap">
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as "meta" | "google")}
                  >
                    <option value="meta">Meta Ads</option>
                    <option value="google">Google Ads</option>
                  </select>
                  <ChevronDown size={14} />
                </span>
              </label>
              <label className="field">
                Format
                <span className="select-wrap">
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as "video" | "image" | "carousel")}
                  >
                    <option value="video">Video</option>
                    <option value="image">Static</option>
                    <option value="carousel">Carousel</option>
                  </select>
                  <ChevronDown size={14} />
                </span>
              </label>
            </div>
            <label className="field">
              Ad headline / hook
              <input
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g. Stop wasting money on overpriced gear"
              />
            </label>
            <label className="field">
              Primary ad copy
              <textarea
                value={primaryText}
                onChange={(e) => setPrimaryText(e.target.value)}
                rows={4}
                placeholder="Paste the full ad body copy here…"
                className="field-textarea"
              />
            </label>
            <label className="field">
              Call to action (CTA)
              <input
                value={cta}
                onChange={(e) => setCta(e.target.value)}
                placeholder="e.g. Shop Now, Claim 25% Off"
              />
            </label>
            <div className="form-foot">
              <span className="sample-hint">
                <span className="status-dot" />
                0 API credits used
              </span>
              <Button variant="lime" type="button" onClick={analyzeSingle}>
                <Sparkles size={15} /> Run Decision Model
              </Button>
            </div>
          </div>
        </section>

        <section className="panel pipeline-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "16px" }}>
          <div>
            <div className="panel-title">
              <span className="icon-square">
                <FileUp size={18} />
              </span>
              <h2>Bulk upload JSON / CSV</h2>
            </div>
            <p className="muted" style={{ marginTop: "10px" }}>
              Upload an exported Apify JSON dataset or a CSV file with columns:{" "}
              <code>headline,primaryText,cta,platform,format</code>.
            </p>
          </div>
          <label className="upload-dropzone">
            <Upload size={26} />
            <strong>Click to choose .JSON or .CSV</strong>
            <span>Processed 100% locally in your browser</span>
            <input type="file" accept=".json,.csv" onChange={handleFileUpload} style={{ display: "none" }} />
          </label>
          {status && <p className="done" style={{ alignSelf: "flex-start" }}>{status}</p>}
        </section>
      </div>

      {results.length > 0 && (
        <section className="highlights">
          <div className="section-heading">
            <div>
              <h2>
                Scored ads <span className="count">{results.length}</span>
              </h2>
              <p>Binary flags (Offer / Promo / Problem–Solution), Hook Score, and CTA Grade.</p>
            </div>
          </div>
          <div className="panel table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Platform</th>
                  <th>Hook / Headline</th>
                  <th>Category</th>
                  <th>Binary (O/P/PS)</th>
                  <th>Hook Score</th>
                  <th>Offer</th>
                  <th>CTA</th>
                </tr>
              </thead>
              <tbody>
                {results.map((ad) => (
                  <tr key={ad.id}>
                    <td><span className="count">{ad.platform.toUpperCase()}</span></td>
                    <td style={{ maxWidth: "280px" }}><strong>{ad.hook}</strong></td>
                    <td>{ad.category}</td>
                    <td>
                      <div className="flag-row">
                        <span className={ad.binaryFlags.isOffer ? "flag-on" : "flag-off"}>O:{ad.binaryFlags.isOffer}</span>
                        <span className={ad.binaryFlags.isPromo ? "flag-on" : "flag-off"}>P:{ad.binaryFlags.isPromo}</span>
                        <span className={ad.binaryFlags.isProblemSolution ? "flag-on" : "flag-off"}>PS:{ad.binaryFlags.isProblemSolution}</span>
                      </div>
                    </td>
                    <td><strong>{ad.hookScore100}/100</strong></td>
                    <td>{ad.offer}</td>
                    <td>{ad.cta} <span className="done">{ad.ctaGrade}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  )
}
