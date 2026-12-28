"use client"

import { useState } from "react"
import { Download, FileUp, Sparkles, Upload } from "lucide-react"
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
    setStatus("Analyzed with 0-cost Decision Model.")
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
        // Simple CSV parser (headline,primaryText,cta,platform,format)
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
    a.download = `ad-intelligence-export-${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div style={{ display: "grid", gap: "20px", maxWidth: "1100px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h1 style={{ fontSize: "24px", fontWeight: 700, margin: 0 }}>Free Ad Import & Manual Analyzer</h1>
          <p style={{ opacity: 0.75, marginTop: "4px" }}>
            Zero-credit backup: Paste ads from Meta Ad Library / Google Transparency Center or upload JSON/CSV for instant Decision Model scoring.
          </p>
        </div>
        {results.length > 0 && (
          <button
            onClick={downloadCSV}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 16px",
              borderRadius: "8px",
              background: "#10b981",
              color: "#fff",
              fontWeight: 600,
              border: "none",
              cursor: "pointer",
            }}
          >
            <Download size={16} /> Export CSV ({results.length})
          </button>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
        <div style={{ padding: "18px", borderRadius: "12px", border: "1px solid rgba(148,163,184,0.25)", display: "grid", gap: "10px" }}>
          <strong style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <Sparkles size={16} /> Paste Single Ad Copy
          </strong>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
            <input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Brand name" style={{ padding: "8px", borderRadius: "6px", border: "1px solid rgba(148,163,184,0.3)" }} />
            <select value={platform} onChange={(e) => setPlatform(e.target.value as "meta" | "google")} style={{ padding: "8px", borderRadius: "6px", border: "1px solid rgba(148,163,184,0.3)" }}>
              <option value="meta">Meta Ads</option>
              <option value="google">Google Ads</option>
            </select>
            <select value={format} onChange={(e) => setFormat(e.target.value as "video" | "image" | "carousel")} style={{ padding: "8px", borderRadius: "6px", border: "1px solid rgba(148,163,184,0.3)" }}>
              <option value="video">Video</option>
              <option value="image">Static Image</option>
              <option value="carousel">Carousel</option>
            </select>
          </div>
          <input value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Ad Headline / Hook" style={{ padding: "8px", borderRadius: "6px", border: "1px solid rgba(148,163,184,0.3)" }} />
          <textarea value={primaryText} onChange={(e) => setPrimaryText(e.target.value)} rows={4} placeholder="Paste full ad copy here..." style={{ padding: "8px", borderRadius: "6px", border: "1px solid rgba(148,163,184,0.3)" }} />
          <input value={cta} onChange={(e) => setCta(e.target.value)} placeholder="CTA (e.g. Shop Now, Claim 20% Off)" style={{ padding: "8px", borderRadius: "6px", border: "1px solid rgba(148,163,184,0.3)" }} />
          <button onClick={analyzeSingle} style={{ padding: "10px", borderRadius: "8px", background: "#4f46e5", color: "#fff", fontWeight: 600, border: "none", cursor: "pointer" }}>
            Run Decision Model (Free)
          </button>
        </div>

        <div style={{ padding: "18px", borderRadius: "12px", border: "1px solid rgba(148,163,184,0.25)", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "12px" }}>
          <div>
            <strong style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <FileUp size={16} /> Bulk Upload JSON / CSV
            </strong>
            <p style={{ fontSize: "13px", opacity: 0.75, marginTop: "6px" }}>
              Upload exported Apify JSON or a CSV file with columns: <code>headline,primaryText,cta,platform,format</code>.
            </p>
          </div>
          <label style={{ border: "2px dashed rgba(148,163,184,0.4)", borderRadius: "10px", padding: "32px", textAlign: "center", cursor: "pointer" }}>
            <Upload size={24} style={{ margin: "0 auto 8px" }} />
            <div>Click to upload .JSON or .CSV</div>
            <input type="file" accept=".json,.csv" onChange={handleFileUpload} style={{ display: "none" }} />
          </label>
          {status && <div style={{ fontSize: "13px", color: "#10b981", fontWeight: 600 }}>{status}</div>}
        </div>
      </div>

      {results.length > 0 && (
        <div style={{ overflowX: "auto", border: "1px solid rgba(148,163,184,0.25)", borderRadius: "12px" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid rgba(148,163,184,0.25)" }}>
                <th style={{ padding: "10px" }}>Platform</th>
                <th style={{ padding: "10px" }}>Hook / Headline</th>
                <th style={{ padding: "10px" }}>Category</th>
                <th style={{ padding: "10px" }}>Binary (O/P/PS)</th>
                <th style={{ padding: "10px" }}>Hook Score</th>
                <th style={{ padding: "10px" }}>Offer</th>
                <th style={{ padding: "10px" }}>CTA</th>
              </tr>
            </thead>
            <tbody>
              {results.map((ad) => (
                <tr key={ad.id} style={{ borderBottom: "1px solid rgba(148,163,184,0.12)" }}>
                  <td style={{ padding: "10px", textTransform: "uppercase", fontWeight: 600 }}>{ad.platform}</td>
                  <td style={{ padding: "10px", maxWidth: "280px" }}>{ad.hook}</td>
                  <td style={{ padding: "10px" }}>{ad.category}</td>
                  <td style={{ padding: "10px", fontFamily: "monospace" }}>
                    {ad.binaryFlags.isOffer}/{ad.binaryFlags.isPromo}/{ad.binaryFlags.isProblemSolution}
                  </td>
                  <td style={{ padding: "10px", fontWeight: 700 }}>{ad.hookScore100}/100</td>
                  <td style={{ padding: "10px" }}>{ad.offer}</td>
                  <td style={{ padding: "10px" }}>{ad.cta} ({ad.ctaGrade})</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
