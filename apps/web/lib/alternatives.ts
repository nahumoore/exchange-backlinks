/**
 * Data for /alternatives/[slug] pages — competitor names, one-line
 * positioning, and pricing notes used in page metadata and the shared
 * hero. The long-form comparison for each lives in the matching MDX file
 * under content/alternatives/. Keep pricing notes factual and dated in the
 * MDX body (SaaS pricing changes). The one exception is `description`,
 * which quotes the price for the search snippet: update it together with
 * the MDX whenever a competitor's pricing changes.
 */
export type Alternative = {
  slug: string
  name: string
  category: string
  tagline: string
  /**
   * Optional name for the SEO title when people search the brand under
   * another name too (e.g. "Featured.com (Terkel)"). Defaults to `name`.
   */
  searchName?: string
  /**
   * Meta description. Specific facts (price, model, the catch) instead of a
   * shared template: in Nov–Dec 2026 GSC showed several of these pages on
   * page 1 with 0 clicks while every snippet read the same. Keep it under
   * ~160 characters.
   */
  description: string
  /**
   * How many alternatives the page lists, Exchange Backlinks included. Set it
   * only when the MDX body really lists that many: it leads the title.
   */
  listCount?: number
  /**
   * Set when this one comparison is revised on its own (YYYY-MM-DD).
   * Defaults to ALTERNATIVES_UPDATED. Never bump it automatically.
   */
  updated?: string
  /**
   * Set for pages added after the original batch (YYYY-MM-DD).
   * Defaults to ALTERNATIVES_PUBLISHED.
   */
  published?: string
}

export const ALTERNATIVES: Alternative[] = [
  {
    slug: "distribb",
    name: "Distribb",
    category: "AI content platform",
    tagline:
      "AI blog-content subscription with a backlink exchange bundled in.",
    description:
      "Distribb runs $97–$495/mo and auto-places exchange links in AI articles. Compare Distribb alternatives, including a free exchange where you pick the partner.",
    updated: "2026-12-13",
  },
  {
    slug: "outrank",
    name: "Outrank",
    category: "AI content platform",
    tagline:
      "AI content automation tool whose subscribers can also swap backlinks.",
    description:
      "Outrank is $99/mo for AI articles plus a credit-based backlink exchange. Compare Outrank alternatives for backlinks, including a free niche-matched exchange.",
  },
  {
    slug: "karmalinks",
    name: "KarmaLinks",
    category: "backlink exchange platform",
    tagline: "A karma-point backlink exchange club for B2B SaaS companies.",
    description:
      "KarmaLinks needs DR 15+ and runs on karma points and ABC swaps. Compare KarmaLinks alternatives, including a free B2B link exchange with no DR minimum.",
  },
  {
    slug: "rankchase",
    name: "RankChase",
    category: "backlink exchange platform",
    tagline: "Automated niche-matched backlink exchange with a paid tier.",
    description:
      "RankChase's free tier hides who you're matched with; Premium is $19/mo per site. Compare RankChase alternatives, including a free exchange that shows it.",
  },
  {
    slug: "arvow",
    name: "Arvow",
    category: "AI content platform",
    tagline:
      "AI content and autoblogging suite with an automatic backlink exchange feature.",
    description:
      "Arvow's backlink exchange needs a $39–$249/mo plan and lets AI insert the links. Compare Arvow alternatives, including a free exchange where you place each link.",
  },
  {
    slug: "ranklytics",
    name: "Ranklytics",
    category: "AI content platform",
    tagline:
      "AI SEO content tool that also automates backlink exchange matching.",
    description:
      "Ranklytics bundles its backlink exchange into $19–79/mo AI content plans. Compare Ranklytics alternatives, including a free exchange with no subscription.",
  },
  {
    slug: "collaborator",
    name: "Collaborator.pro",
    category: "link building marketplace",
    tagline:
      "A pay-per-placement guest post and PR marketplace, not a link trade.",
    description:
      "Collaborator.pro sells placements for about $46–$400 each, plus a 10% fee. Compare Collaborator alternatives, including a free way to trade links with B2B sites.",
    updated: "2026-12-13",
  },
  {
    slug: "authority-exchange",
    name: "Authority Exchange",
    category: "backlink exchange platform",
    tagline: "A credit-based link exchange marketplace with a paid tier.",
    description:
      "Authority Exchange charges a monthly fee and prices links in DR-based credits. Compare Authority Exchange alternatives, including a free niche-matched exchange.",
  },
  {
    slug: "help-a-b2b-writer",
    name: "Help a B2B Writer",
    category: "source-request platform",
    tagline:
      "Matches B2B writers with expert sources for quotes, not backlinks.",
    description:
      "Help a B2B Writer is now MentionMatch, and a used quote doesn't guarantee a link. Compare HARO, Featured.com, Qwoted and a free B2B link exchange.",
    updated: "2026-12-23",
  },
  {
    slug: "featured",
    name: "Featured.com",
    // "terkel" alone gets ~260 US searches/mo (DataForSEO, 2026-11).
    searchName: "Featured.com (Terkel)",
    category: "source-request platform",
    tagline: "AI assistant for PR (formerly Terkel) with free and paid plans.",
    description:
      "Featured.com (formerly Terkel): free plan, paid from $39/mo, links not guaranteed. Compare alternatives like HARO, Qwoted, SourceBottle and a free exchange.",
    updated: "2026-12-23",
  },
  {
    slug: "haro",
    name: "HARO",
    category: "source-request platform",
    tagline:
      "Free journalist-source matching by email digest — quotes, not links.",
    description:
      "7 HARO alternatives compared: Featured.com, Qwoted, Source of Sources, SourceBottle, MentionMatch and more, plus a free option where the link is the deal.",
    listCount: 7,
    updated: "2026-12-23",
  },
  {
    slug: "qwoted",
    name: "Qwoted",
    category: "source-request platform",
    tagline:
      "Connects reporters with expert sources, with a cap on monthly pitches.",
    description:
      "Qwoted's free plan stops at 2 pitches a month and Pro is $149.99. Compare 7 Qwoted alternatives by price and pitch limits, including free ones like HARO.",
    listCount: 7,
    published: "2026-12-23",
    updated: "2026-12-23",
  },
]

/**
 * Publication dates for the comparison pages, used in the sitemap's lastmod,
 * the Article schema, and the page title's year. Bump ALTERNATIVES_UPDATED
 * whenever the comparisons are meaningfully revised — never automatically,
 * so lastmod stays an honest freshness signal.
 */
export const ALTERNATIVES_PUBLISHED = "2026-07-10"
export const ALTERNATIVES_UPDATED = "2026-11-07"

/** When this comparison was last meaningfully revised (YYYY-MM-DD). */
export function alternativeUpdated(alternative: Alternative) {
  return alternative.updated ?? ALTERNATIVES_UPDATED
}

/** Most recent revision across all comparisons, for the index page. */
export function latestAlternativesUpdate() {
  return (
    ALTERNATIVES.map(alternativeUpdated).sort().at(-1) ?? ALTERNATIVES_UPDATED
  )
}

export function getAlternative(slug: string): Alternative | undefined {
  return ALTERNATIVES.find((a) => a.slug === slug)
}

/** The other alternatives in the same category, for the "other options" list. */
export function getRelatedAlternatives(alternative: Alternative) {
  return ALTERNATIVES.filter(
    (a) => a.category === alternative.category && a.slug !== alternative.slug
  )
}

/**
 * SEO title for a comparison page. People search "X alternatives" and
 * "best X alternative", so lead with that instead of the brand name.
 */
export function alternativeTitle(alternative: Alternative) {
  const year = alternativeUpdated(alternative).slice(0, 4)
  const name = alternative.searchName ?? alternative.name
  const count = alternative.listCount ? `${alternative.listCount} ` : ""
  return `${count}Best ${name} Alternatives in ${year} (Free & Paid)`
}
