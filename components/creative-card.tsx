import Image from "next/image"
import Link from "next/link"
import {
  CalendarDays,
  Copy,
  Image as ImageIcon,
  Play,
  Star,
  Trophy,
} from "lucide-react"
import {
  formatLabel,
  isWinner,
  platformLabel,
  type Creative,
} from "@/lib/model"

export function Artwork({
  ad,
  full = false,
  poster = ad.poster,
}: {
  ad: Creative
  full?: boolean
  poster?: string
}) {
  return (
    <div className={`artwork tone-${poster} ${full ? "art-full" : ""}`}>
      <Image
        src={`/creatives/${poster}.webp`}
        alt={`Roam Supply sample creative: ${ad.title}`}
        fill
        sizes={full ? "480px" : "(max-width: 650px) 95vw, 32vw"}
        unoptimized
      />
      <div className="art-type" aria-hidden="true">
        <small>ROAM SUPPLY</small>
        <strong>
          {ad.art[0]}
          <br />
          {ad.art[1]}
        </strong>
      </div>
      {!full && (
        <span className="format-tag">
          {ad.format === "video" ? (
            <Play size={12} />
          ) : ad.format === "carousel" ? (
            <Copy size={12} />
          ) : (
            <ImageIcon size={12} />
          )}{" "}
          {formatLabel(ad.format)}
        </span>
      )}
    </div>
  )
}
export function CreativeCard({
  ad,
  href,
  onOpen,
}: {
  ad: Creative
  href?: string
  onOpen?: () => void
}) {
  const body = (
    <>
      <Artwork ad={ad} />
      <div className="creative-details">
        <div className="card-platform">
          {platformLabel(ad.platform)}
          <span>·</span>
          {ad.category}
        </div>
        <h3>{ad.title}</h3>
        <div className="creative-metrics">
          <span>
            <CalendarDays size={14} /> {ad.days} days
          </span>
          <span>
            <Star size={14} /> {ad.score.toFixed(1)} hook
          </span>
          {isWinner(ad) && (
            <span className="win-tag">
              <Trophy size={12} /> Winner
            </span>
          )}
        </div>
      </div>
    </>
  )
  return href ? (
    <Link href={href} className="creative-card">
      {body}
    </Link>
  ) : (
    <button
      type="button"
      id={`open-${ad.id}`}
      className="creative-card"
      onClick={onOpen}
      aria-haspopup="dialog"
    >
      {body}
    </button>
  )
}
