#!/usr/bin/env node
/**
 * Submits URLs to IndexNow (Bing, Yandex, Seznam, Naver, Yep…), so they
 * recrawl changed pages within minutes instead of waiting for the sitemap.
 *
 * The key is public by design: search engines verify it by fetching
 * https://exchange-backlinks.com/<key>.txt (apps/web/public/<key>.txt).
 *
 * Usage (from apps/web, after the change is deployed):
 *   pnpm indexnow                        # every URL in the live sitemap
 *   pnpm indexnow --since 2026-12-01     # only URLs with lastmod >= date
 *   pnpm indexnow /guides/foo /          # specific paths or URLs
 *   pnpm indexnow --dry-run …            # print, don't submit
 */

const SITE_URL = "https://exchange-backlinks.com"
const KEY = "5be7e609e885e8d8426f19d45cfc077d"
const ENDPOINT = "https://api.indexnow.org/indexnow"

const args = process.argv.slice(2)
const dryRun = args.includes("--dry-run")
const sinceIndex = args.indexOf("--since")
const since = sinceIndex === -1 ? null : args[sinceIndex + 1]
if (sinceIndex !== -1 && !/^\d{4}-\d{2}-\d{2}$/.test(since ?? "")) {
  console.error("--since expects a date like 2026-12-01")
  process.exit(1)
}
const explicit = args.filter(
  (arg, i) =>
    !arg.startsWith("--") && !(sinceIndex !== -1 && i === sinceIndex + 1)
)

async function sitemapUrls() {
  const res = await fetch(`${SITE_URL}/sitemap.xml`)
  if (!res.ok) throw new Error(`sitemap.xml returned HTTP ${res.status}`)
  const xml = await res.text()
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)]
    .map(([, block]) => ({
      loc: block.match(/<loc>(.*?)<\/loc>/)?.[1],
      lastmod: block.match(/<lastmod>(.*?)<\/lastmod>/)?.[1],
    }))
    .filter((entry) => entry.loc)
    .filter(
      (entry) =>
        !since || (entry.lastmod && entry.lastmod.slice(0, 10) >= since)
    )
    .map((entry) => entry.loc)
}

const urls = explicit.length
  ? explicit.map((u) => new URL(u, SITE_URL).toString())
  : await sitemapUrls()

if (urls.length === 0) {
  console.log("No URLs to submit.")
  process.exit(0)
}

const foreign = urls.filter((u) => new URL(u).host !== new URL(SITE_URL).host)
if (foreign.length) {
  console.error(`Refusing URLs outside ${SITE_URL}:\n${foreign.join("\n")}`)
  process.exit(1)
}

console.log(`${dryRun ? "Would submit" : "Submitting"} ${urls.length} URL(s):`)
for (const url of urls) console.log(`  ${url}`)
if (dryRun) process.exit(0)

const res = await fetch(ENDPOINT, {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: new URL(SITE_URL).host,
    key: KEY,
    keyLocation: `${SITE_URL}/${KEY}.txt`,
    urlList: urls,
  }),
})

// 200 = accepted, 202 = accepted, key validation pending.
console.log(`IndexNow responded HTTP ${res.status} ${res.statusText}`)
const body = await res.text()
if (body) console.log(body)
if (!res.ok) process.exit(1)
