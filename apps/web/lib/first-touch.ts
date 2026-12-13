import { z } from "zod"

// First-touch attribution: where a visitor came from on their first page
// view, kept in localStorage until they sign up, then stored once on
// members.signup_source. Lets us tell Google traffic from AI assistants
// (ChatGPT, Perplexity, … send a referrer and/or utm_source) and direct visits.

const STORAGE_KEY = "eb_first_touch"

const shortText = z.string().trim().max(200).optional()

export const firstTouchSchema = z.object({
  referrer: z.string().trim().max(500).optional(),
  landing_path: z.string().trim().max(500).optional(),
  utm_source: shortText,
  utm_medium: shortText,
  utm_campaign: shortText,
})

export type FirstTouch = z.infer<typeof firstTouchSchema>

function bareHost(hostname: string) {
  return hostname.replace(/^www\./, "")
}

/** Records the current page view as the first touch, unless one is already
 * stored. Browser-only; silently does nothing if storage is unavailable. */
export function recordFirstTouch() {
  try {
    if (window.localStorage.getItem(STORAGE_KEY)) return

    const url = new URL(window.location.href)
    const touch: FirstTouch = { landing_path: url.pathname }

    if (document.referrer) {
      const referrer = new URL(document.referrer)
      // Internal navigation isn't a source.
      if (bareHost(referrer.hostname) !== bareHost(url.hostname)) {
        touch.referrer = referrer.href.slice(0, 500)
      }
    }
    for (const key of ["utm_source", "utm_medium", "utm_campaign"] as const) {
      const value = url.searchParams.get(key)?.trim()
      if (value) touch[key] = value.slice(0, 200)
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(touch))
  } catch {
    // Storage blocked or malformed referrer: attribution is best-effort.
  }
}

/** Reads the stored first touch, or undefined if there is none. */
export function readFirstTouch(): FirstTouch | undefined {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return undefined
    const parsed = firstTouchSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : undefined
  } catch {
    return undefined
  }
}
