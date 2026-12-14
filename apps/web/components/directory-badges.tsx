// Directory badges, required to get listed (and get a backlink) on these directories.
// Their free plans only list a site that links back to them from its homepage or footer,
// so these links must stay dofollow (no rel="nofollow") and stay in the sitewide footer.
// Removing a badge can get our listing, and the backlink it gives us, taken down.
// Add new directories here when their free listing asks for a badge, and remove a badge
// if that directory doesn't list us (no listing means no backlink to justify it).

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
  {
    name: "Startup Fame",
    href: "https://startupfa.me/s/exchange-backlinks?utm_source=exchange-backlinks.com",
    img: "https://startupfa.me/badges/featured-badge.webp",
    width: 114,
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
    </div>
  )
}
