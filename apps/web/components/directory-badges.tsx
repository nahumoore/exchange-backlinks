// Directory badges, required to get listed (and get a backlink) on these directories.
// Their free plans only list a site that links back to them from its homepage or footer,
// so these links must stay dofollow (no rel="nofollow") and stay in the sitewide footer.
// Removing a badge can get our listing, and the backlink it gives us, taken down.
// Add new directories here when their free listing asks for a badge.

const BADGES = [
  {
    name: "Fazier",
    href: "https://fazier.com",
    img: "https://fazier.com/api/v1/public/badges/launch_badges.svg?badge_type=featured&theme=neutral",
    width: 152,
  },
  {
    name: "Twelve Tools",
    href: "https://twelve.tools",
    img: "https://twelve.tools/badge1-light.svg",
    width: 133,
  },
]

export function DirectoryBadges() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-[13px] text-ink-muted">Featured on</span>
      {BADGES.map((badge) => (
        <a key={badge.name} href={badge.href} target="_blank" rel="noopener">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={badge.img}
            alt={`Featured on ${badge.name}`}
            width={badge.width}
            height={36}
            loading="lazy"
            className="h-9 w-auto"
          />
        </a>
      ))}
      {/* Turbo0 has no badge image: its free plan only asks for a link back. */}
      <a
        href="https://turbo0.com"
        target="_blank"
        rel="noopener"
        className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-card px-3 text-xs font-medium text-ink-secondary transition-colors hover:text-ink"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://turbo0.com/logo.png"
          alt=""
          width={16}
          height={16}
          loading="lazy"
          className="size-4"
        />
        Featured on Turbo0
      </a>
    </div>
  )
}
