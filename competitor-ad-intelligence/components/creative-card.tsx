import Image from "next/image"
import Link from "next/link"
import {
  CalendarDays,
  Copy,
  Flame,
  Image as ImageIcon,
  Play,
  Star,
  Trophy,
} from "lucide-react"
import { inferBinaryFlags } from "@/lib/decision-engine"
import {
  formatLabel,
  isScaling,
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
  const isExternal = /^https?:\/\//i.test(poster)
  const toneClass = isExternal ? "tone-external" : `tone-${poster}`
  return (
    <div className={`artwork ${toneClass} ${full ? "art-full" : ""}`}>
      {isExternal ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={poster}
          alt={`${ad.brand || "Competitor"} creative: ${ad.title}`}
          className="external-poster"
          loading="lazy"
        />
      ) : (
        <Image
          src={`/creatives/${poster}.webp`}
          alt={`${ad.brand || "Roam Supply"} creative: ${ad.title}`}
          fill
          sizes={full ? "480px" : "(max-width: 650px) 95vw, 32vw"}
          unoptimized
        />
      )}
      {!isExternal && (
        <div className="art-type" aria-hidden="true">
          <small>{(ad.brand || "ROAM SUPPLY").toUpperCase()}</small>
          <strong>
            {ad.art[0]}
            <br />
            {ad.art[1]}
          </strong>
        </div>
      )}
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
  const flags = ad.binaryFlags ?? inferBinaryFlags(`${ad.title} ${ad.hook} ${ad.copy} ${ad.offer}`)
  const hook100 = ad.hookScore100 ?? Math.round(ad.score * 10)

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
        <div className="flag-row" aria-label="Decision model binary flags">
          <span className={flags.isOffer ? "flag-on" : "flag-off"}>Offer:{flags.isOffer}</span>
          <span className={flags.isPromo ? "flag-on" : "flag-off"}>Promo:{flags.isPromo}</span>
          <span className={flags.isProblemSolution ? "flag-on" : "flag-off"}>Prob-Sol:{flags.isProblemSolution}</span>
        </div>
        <div className="creative-metrics">
          <span>
            <CalendarDays size={14} /> {ad.days}d
          </span>
          <span>
            <Star size={14} /> {hook100}/100
          </span>
          {isWinner(ad) && (
            <span className="win-tag">
              <Trophy size={12} /> Winner
            </span>
          )}
          {!isWinner(ad) && isScaling(ad) && (
            <span className="scaling-tag">
              <Flame size={12} /> Scaling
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
