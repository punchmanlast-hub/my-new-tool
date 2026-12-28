import type { Creative, Scan, SortKey } from "./model"

export const fixtures: Creative[] = [
  {
    id: "daypack",
    title: "The everyday carry",
    art: ["Carry less.", "Do more."],
    platform: "meta",
    format: "image",
    poster: "daypack",
    active: true,
    days: 84,
    startedDaysAgo: 84,
    category: "Problem–Solution",
    hook: "Carry less. Do more.",
    score: 9.4,
    offer: "One compact pack for a working day and the commute home.",
    strength: 8.1,
    durability: "Evergreen",
    risk: "low",
    why: "The contrast between two short verbs names the benefit before the reader has to inspect a feature. One isolated pack keeps the visual focused.",
    copy: "Your laptop, lunch and last-minute plans. Meet the daypack that keeps a full day in order.",
    cta: "Shop now",
    variations: [
      "Show the morning pack-up in one continuous shot.",
      "Open on a crowded train, then reveal the slim profile.",
      "Lay out a full workday beside the empty bag.",
    ],
  },
  {
    id: "ridge",
    title: "Off the clock",
    art: ["Take the", "long way."],
    platform: "meta",
    format: "video",
    poster: "ridge",
    video: "ridge",
    active: true,
    days: 67,
    startedDaysAgo: 67,
    category: "Lifestyle / Aspiration",
    hook: "Take the long way.",
    score: 8.9,
    offer: "A lightweight trail pack for spontaneous weekend trips.",
    strength: 6.8,
    durability: "Evergreen",
    risk: "low",
    why: "An open landscape gives the viewer a specific destination to imagine. The invitation fits a weekend ritual without promising a measurable outcome.",
    copy: "Close the laptop. Leave room for the unexpected. Our trail pack goes where your weekend takes you.",
    cta: "Explore the collection",
    variations: [
      "Begin with a laptop closing and cut to a trailhead.",
      "Follow one bag from the train station to a summit.",
      "Start with the sound of gravel underfoot before showing the pack.",
    ],
  },
  {
    id: "sling",
    title: "The city sling launch",
    art: ["Small bag.", "Big plans."],
    platform: "google",
    format: "image",
    poster: "sling",
    active: true,
    days: 42,
    startedDaysAgo: 42,
    category: "Product Announcement",
    hook: "Small bag. Big plans.",
    score: 8.6,
    offer: "A new crossbody sized for daily essentials.",
    strength: 7.6,
    durability: "Launch-led",
    risk: "low",
    why: "The line resolves a familiar trade-off between size and utility. A single contrasting product is readable at a glance.",
    copy: "Meet the City Sling. Phone, wallet, keys. All within reach, all day.",
    cta: "Discover the sling",
    variations: [
      "Introduce the sling through the three objects it holds.",
      "Open on a jacket pocket overflowing with essentials.",
      "Show the adjustment strap moving between two fits.",
    ],
  },
  {
    id: "cubes",
    title: "The packing set offer",
    art: ["Pack more.", "Spend less."],
    platform: "google",
    format: "carousel",
    poster: "cubes",
    slides: ["cubes", "daypack", "sling"],
    active: true,
    days: 26,
    startedDaysAgo: 26,
    category: "Offer / Promo",
    hook: "Pack more. Spend less.",
    score: 8.1,
    offer: "Sample bundle pricing takes 15% off three packing essentials.",
    strength: 9.2,
    durability: "Offer-led",
    risk: "med",
    why: "Three coordinated products make the bundle tangible. Any real discount would need a documented comparison price and applicable dates.",
    copy: "Build a travel kit in one go. Save 15% on the three-piece packing bundle in this example offer.",
    cta: "View the bundle",
    variations: [
      "Lay out the three items and label what each replaces.",
      "Lead with a side-by-side bundle price comparison.",
      "Unpack the kit in the order a traveler would use it.",
    ],
  },
  {
    id: "studio",
    title: "Inside the workshop",
    art: ["Made with", "purpose."],
    platform: "meta",
    format: "video",
    poster: "studio",
    video: "studio",
    active: true,
    days: 19,
    startedDaysAgo: 19,
    category: "Founder / Story",
    hook: "The first version started on this table.",
    score: 8.7,
    offer: "A closer look at the details behind the original pack.",
    strength: 6.4,
    durability: "Evergreen",
    risk: "low",
    why: "A physical worktable anchors the origin story in a scene. A specific design choice gives the viewer something to remember.",
    copy: "Before the first shipment, there was one worktable and a pile of prototypes. Step inside the workshop.",
    cta: "Read our story",
    variations: [
      "Let the founder open a drawer of early prototypes.",
      "Show a discarded design beside the finished one.",
      "Follow one seam from a sketch to the sample bag.",
    ],
  },
  {
    id: "tote",
    title: "A commuter’s field notes",
    art: ["My daily", "go-to."],
    platform: "google",
    format: "image",
    poster: "tote",
    active: false,
    days: 12,
    startedDaysAgo: 38,
    category: "Social Proof / UGC",
    hook: "What actually fits in my work tote?",
    score: 7.8,
    offer: "A practical walk-through of a commuter tote.",
    strength: 6.9,
    durability: "Routine-led",
    risk: "low",
    why: "The contents give a concrete answer to a common buyer question. An everyday setting supports the first-person point of view.",
    copy: "From the train to the desk. A sample first-person look at the tote that carries a typical workday.",
    cta: "See the tote",
    variations: [
      "Start with a real commuter’s packing checklist.",
      "Film a top-down bag tour at the end of a shift.",
      "Ask a customer to show the pocket they use most.",
    ],
  },
]

export const seedRuns: Scan[] = [
  {
    id: "roam-us",
    brand: "Roam Supply",
    platform: "both",
    country: "US",
    limit: 50,
    createdAt: Date.UTC(2026, 11, 18, 10),
    completedAt: Date.UTC(2026, 11, 18, 10, 1),
  },
  {
    id: "roam-mx",
    brand: "Roam Supply",
    platform: "meta",
    country: "MX",
    limit: 100,
    createdAt: Date.UTC(2026, 11, 17, 14),
    completedAt: Date.UTC(2026, 11, 17, 14, 1),
  },
  {
    id: "roam-pk",
    brand: "Roam Supply",
    platform: "google",
    country: "PK",
    limit: 50,
    createdAt: Date.UTC(2026, 11, 16, 8),
    completedAt: Date.UTC(2026, 11, 16, 8, 1),
  },
]

export const adsFor = (run: Scan) => {
  if (Array.isArray(run.ads) && run.ads.length > 0) {
    return run.ads.slice(0, run.limit)
  }
  return fixtures
    .filter((a) => run.platform === "both" || a.platform === run.platform)
    .slice(0, run.limit)
}
export function sortAds(ads: Creative[], sort: SortKey) {
  return [...ads].sort((a, b) => {
    if (sort === "hook") return b.score - a.score
    if (sort === "newest") return a.startedDaysAgo - b.startedDaysAgo
    return b.days - a.days
  })
}
export function stats(ads: Creative[]) {
  const active = ads.filter((ad) => ad.active)
  const video = active.filter((ad) => ad.format === "video").length
  const videoPct = active.length ? Math.round((100 * video) / active.length) : 0
  return {
    active: active.length,
    videoPct,
    staticPct: active.length ? 100 - videoPct : 0,
    average: active.length
      ? (active.reduce((sum, ad) => sum + ad.score, 0) / active.length).toFixed(
          1,
        )
      : "—",
    longest: Math.max(0, ...active.map((ad) => ad.days)),
  }
}
