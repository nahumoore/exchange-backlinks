<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# exchange-backlinks.com

## Language

- **Everything in the project must be in English:** code, comments, identifiers, commit messages, PR descriptions, docs, and all user-facing copy (site, emails).
- The user sometimes writes in Spanish. When they do, **reply to them in Spanish**. Their language only changes how you talk to them in chat; whatever you write into the project stays in English.

## Main purpose

**The main purpose of this project and the exchange-backlinks.com domain is to be a free service that works as a lead magnet for [Mentiohunt](https://mentiohunt.com).** Everything here exists to attract Mentiohunt's ideal customers with something genuinely useful and free, then send them to Mentiohunt.

## What this is

A **100% free backlink exchange system** for SEOs, founders, and small marketing teams. Think "Help a B2B Writer" / HARO, but instead of journalist–source matching, it matches **sites in the same B2B niche** so they can exchange backlinks with each other.

This is an **open-source project**: https://github.com/nahumoore/exchange-backlinks (the site footer links to it with a "Star on GitHub" CTA).

**Business purpose:** this is a free lead magnet whose entire job is lead generation for [Mentiohunt](https://mentiohunt.com) — a paid SaaS ($49–99/mo) that puts backlink acquisition on autopilot for B2B SaaS teams (discovery, outreach, placement coordination). The exchange attracts the exact ICP (founder-led and lean B2B teams doing their own link building), then nudges them toward Mentiohunt.

Keep that framing in mind for every product/copy decision: free, low-friction, genuinely useful — with tasteful Mentiohunt attribution/CTAs, never paywalls.

**Mentiohunt links must be trackable:** never hardcode `https://mentiohunt.com` — build every link with `mentiohuntUrl({ medium, campaign })` from `apps/web/lib/site.ts` (adds `utm_source=exchange-backlinks` + medium/campaign UTMs), and never put `noreferrer` on them (use `rel="noopener"`), so the traffic shows up as attributable in Mentiohunt's analytics. MDX content links to mentiohunt.com are tagged automatically by `apps/web/mdx-components.tsx`.

## Product shape (v1)

- **`/` homepage** — simple landing page explaining the exchange; primary CTA redirects to `/submit`.
- **`/submit`** — signup form where users register their site to participate in exchanges.
- **Matching mechanic (decided):** once a member submits their site, we send **one weekly email** listing their site to other members in the same niche (and theirs to them). Members then discuss directly how and where each link gets swapped — **100% freedom**, no middleman, no rules on placement.
- Everything else (dashboards, member management) is TBD — ask the user before inventing scope.

## Backend (decided)

- **Database:** Supabase Postgres — schema in `supabase/schema.sql`, kept as the full source of truth. The project-scoped `supabase` MCP in `.mcp.json` has write access: apply schema changes with its `apply_migration` tool (one named migration per change), and update `schema.sql` in the same PR. RLS is enabled on every table with **no policies**; all access goes through the server-side secret key via `getSupabaseAdmin()` in `apps/web/lib/supabase/admin.ts`. No `@supabase/ssr`, no browser client, no proxy/middleware — there are no Supabase Auth sessions.
- **Auth:** email-only. `/api/subscribe` emails an HMAC-signed 24h link (`apps/web/lib/verify-token.ts`, `VERIFY_TOKEN_SECRET`); `/api/verify` sets `members.verified_at` and redirects to `/submit-website?id=<memberId>`.
- **Email:** Resend (`apps/web/lib/email.ts`). Until the domain is verified in Resend, `onboarding@resend.dev` only delivers to the account owner — set `RESEND_FROM` once verified.
- **Relay:** members contact each other through masked aliases on `RELAY_DOMAIN` (`relay_threads`); the mail worker hands every inbound email to `/api/relay/inbound`, which logs it (forwarded or the drop reason) to `relay_messages`. That table is the source of truth for how many exchange contacts happen. Two weeks after a thread's first contact, `/api/followups/run` (same weekday cron, after the digest) asks the initiator whether the swap happened; answers go to `exchange_followups`.
- **Attribution:** `members.signup_source` (first-touch referrer/UTMs, set once at signup) and `members.heard_from` (optional "How did you find us?" after adding a site).
- **Env:** `apps/web/.env.local` for dev (gitignored); production values live in the Cloudflare Worker's Variables and Secrets. Declare new env vars in `turbo.json` `globalEnv`.
- `/api/analyze-site` is still a mock (`mockDomainRating` in `apps/web/lib/analyze.ts`); the weekly digest is not built yet.

## Tech stack

- **Monorepo:** pnpm workspaces + Turborepo (Node ≥ 20, pnpm 10)
- **App:** Next.js **16.2.6** (App Router) + React 19 in `apps/web` — see the warning block at the top; the local docs live at `apps/web/node_modules/next/dist/docs/`
- **UI:** shared `@workspace/ui` package — shadcn/ui built on **@base-ui/react** (not Radix), Tailwind CSS **v4** (no `tailwind.config` file; CSS-first config in `packages/ui/src/styles/globals.css`)
- **Icons:** `@tabler/icons-react`
- **Validation:** zod v4
- **Lint/format:** ESLint 9 (flat config) + Prettier with the Tailwind plugin, shared configs in `packages/eslint-config` and `packages/typescript-config`

## Repo layout

```
apps/web/               # the Next.js site (App Router in apps/web/app)
packages/ui/            # shared shadcn/ui components, hooks, lib, global styles
packages/eslint-config/ # shared ESLint flat configs
packages/typescript-config/
```

## Commands

Run from the repo root (Turborepo fans out to workspaces):

```bash
pnpm dev        # start dev servers
pnpm build      # build all
pnpm lint       # ESLint
pnpm typecheck  # tsc --noEmit
pnpm format     # Prettier write
```

## Conventions

- Add shadcn components from the repo root with `pnpm dlx shadcn@latest add <component> -c apps/web` — they land in `packages/ui/src/components/`, not in the app.
- Import shared UI from the workspace package: `import { Button } from "@workspace/ui/components/button"` (also `@workspace/ui/lib/*`, `@workspace/ui/hooks/*`, `@workspace/ui/globals.css`).
- App-specific components live in `apps/web/components/`; only reusable primitives go in `packages/ui`.
- Theming is handled by `next-themes` via `apps/web/components/theme-provider.tsx`.
- **Visual design mirrors [mentiohunt.com](https://mentiohunt.com)** (Figtree headings + Inter body, warm neutrals, one blaze-orange accent). Use the tokens in `packages/ui/src/styles/globals.css` (`text-ink`, `text-ink-secondary`, `text-ink-muted`, `bg-surface`, `border-hairline`, `text-brand`, `bg-brand-tint`, `shadow-card`, …) instead of hardcoded hex values, and reuse the shared pieces: `SiteHeader`, `SiteFooter`, `SectionHeading`/`Eyebrow` (`components/section.tsx`), `FormPageShell` for form flows.
- TypeScript everywhere; validate any user input (forms, API routes) with zod.

## SEO research

- **Topical maps / content plans live in `docs/topical-maps/`** (see its README). Informational articles are `/guides/[slug]`: metadata in `apps/web/lib/guides.ts`, body in `apps/web/content/guides/<slug>.mdx`, authors in `apps/web/lib/authors.ts`, and the MDX building blocks (Figure, YouTube, Callout, Faq, …) in `apps/web/components/guides/`. Check them before creating new content pages, and update their status tables when pages ship.
- **IndexNow (Bing & co.):** after deploying new or changed pages, run `pnpm --filter web indexnow --since <YYYY-MM-DD>` (or pass paths). The key file is `apps/web/public/<key>.txt`; the script is `apps/web/scripts/indexnow.mjs`.
- **Google Search Console is the default data source** for SEO work (rankings, queries, pages, indexing) — use it freely.
- **Never call DataForSEO (any `Data_for_SEO` tool) without the user's explicit consent in the current conversation.** It is a paid API. If keyword volume, difficulty, SERP or competitor data would help, say what you'd query and why, and wait for a yes before running anything.
