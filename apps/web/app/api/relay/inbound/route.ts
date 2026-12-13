import { NextResponse } from "next/server"
import { z } from "zod"

import { sendRelayEmail } from "@/lib/email"
import { DAILY_CAP, reserveEmailSend } from "@/lib/email-budget"
import { getSupabaseAdmin } from "@/lib/supabase/admin"

const bodySchema = z.object({
  to: z.string(),
  from: z.string(),
  subject: z.string().optional(),
  text: z.string().optional(),
  html: z.string().optional(),
})

type Supabase = ReturnType<typeof getSupabaseAdmin>

type RelayOutcome =
  | "forwarded"
  | "send_failed"
  | "unknown_recipient"
  | "unknown_alias"
  | "site_gone"
  | "member_gone"
  | "recipient_unsubscribed"
  | "sender_mismatch"
  | "over_cap"

type RelayThreadMatch = {
  id: string
  site_a_id: string
  site_b_id: string
  niche: string
  alias_is_a: boolean
}

function extractEmail(value: string) {
  const match = value.match(/<([^>]+)>/)
  return (match?.[1] ?? value).trim()
}

function aliasFromAddress(address: string, relayDomain: string) {
  const email = extractEmail(address)
  const suffix = `@${relayDomain}`
  if (!email.toLowerCase().endsWith(suffix.toLowerCase())) return null
  return email.slice(0, email.length - suffix.length)
}

// Records one inbound message in relay_messages so relay usage can be
// measured. Never throws: losing a log row must not stop the relay itself.
async function logRelayMessage(
  supabase: Supabase,
  entry: {
    toAddress: string
    fromEmail: string
    outcome: RelayOutcome
    threadId?: string
    senderSide?: "a" | "b"
  }
) {
  const { error } = await supabase.from("relay_messages").insert({
    to_address: entry.toAddress,
    from_email: entry.fromEmail,
    outcome: entry.outcome,
    thread_id: entry.threadId ?? null,
    sender_side: entry.senderSide ?? null,
  })
  if (error) console.error("relay/inbound: failed to log message", error)
}

// POST /api/relay/inbound — called by the mail worker's Email Routing
// handler for every message it receives. Confirms the sender is the other
// party in the thread, then re-sends to the recipient's real email — this is
// the one-time identity reveal: the site's domain stays hidden forever, but
// the sender's real email is now surfaced (display name + Reply-To) so the
// two parties can finish the conversation directly instead of relaying every
// message from here on. Every message, forwarded or dropped, is logged to
// relay_messages.
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET
  const auth = request.headers.get("authorization")
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 403 })
  }

  const relayDomain = process.env.RELAY_DOMAIN
  if (!relayDomain) {
    console.error("relay/inbound: missing RELAY_DOMAIN env variable")
    return NextResponse.json({ error: "server_error" }, { status: 500 })
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 })
  }
  const { to, from, subject, text, html } = parsed.data
  const toAddress = extractEmail(to)
  const fromEmail = extractEmail(from).toLowerCase()

  const supabase = getSupabaseAdmin()
  const log = (
    outcome: RelayOutcome,
    thread?: { threadId: string; senderSide?: "a" | "b" }
  ) => logRelayMessage(supabase, { toAddress, fromEmail, outcome, ...thread })

  const alias = aliasFromAddress(to, relayDomain)
  if (!alias) {
    // Not addressed to a masked alias — drop without retrying.
    await log("unknown_recipient")
    return NextResponse.json({ ok: true, dropped: "unknown_recipient" })
  }

  // Case-insensitive: senders' mail clients sometimes lowercase the alias.
  const { data: threadRows, error: threadError } = await supabase.rpc(
    "find_relay_thread",
    { p_alias: alias }
  )
  if (threadError) {
    console.error("relay/inbound: thread lookup failed", threadError)
    return NextResponse.json({ error: "server_error" }, { status: 500 })
  }
  const thread = ((threadRows ?? []) as RelayThreadMatch[])[0]
  if (!thread) {
    await log("unknown_alias")
    return NextResponse.json({ ok: true, dropped: "unknown_alias" })
  }

  // Mail TO alias_a goes to site_a's owner, so the sender is site_b's owner.
  const recipientSiteId = thread.alias_is_a
    ? thread.site_a_id
    : thread.site_b_id
  const senderSiteId = thread.alias_is_a ? thread.site_b_id : thread.site_a_id
  const threadLog = {
    threadId: thread.id,
    senderSide: thread.alias_is_a ? ("b" as const) : ("a" as const),
  }

  const { data: sites, error: sitesError } = await supabase
    .from("sites")
    .select("id, member_id, niche, keywords, description, domain_rating")
    .in("id", [recipientSiteId, senderSiteId])
  if (sitesError || !sites || sites.length !== 2) {
    console.error("relay/inbound: site lookup failed", sitesError)
    return NextResponse.json({ error: "server_error" }, { status: 500 })
  }
  const recipientSite = sites.find((s) => s.id === recipientSiteId)
  const senderSite = sites.find((s) => s.id === senderSiteId)
  if (!recipientSite || !senderSite) {
    console.error("relay/inbound: thread references a deleted site", {
      recipientSiteId,
      senderSiteId,
    })
    await log("site_gone", threadLog)
    return NextResponse.json({ ok: true, dropped: "site_gone" })
  }

  const { data: members, error: membersError } = await supabase
    .from("members")
    .select("id, email, unsubscribed_at")
    .in("id", [recipientSite.member_id, senderSite.member_id])
  if (membersError || !members || members.length !== 2) {
    console.error("relay/inbound: member lookup failed", membersError)
    return NextResponse.json({ error: "server_error" }, { status: 500 })
  }
  const recipientMember = members.find((m) => m.id === recipientSite.member_id)
  const senderMember = members.find((m) => m.id === senderSite.member_id)
  const recipientEmail = recipientMember?.email
  const expectedSenderEmail = senderMember?.email
  if (!recipientEmail || !expectedSenderEmail) {
    console.error("relay/inbound: thread references a deleted member")
    await log("member_gone", threadLog)
    return NextResponse.json({ ok: true, dropped: "member_gone" })
  }
  // Don't relay a contact to someone who's left the exchange.
  if (recipientMember?.unsubscribed_at) {
    await log("recipient_unsubscribed", threadLog)
    return NextResponse.json({ ok: true, dropped: "recipient_unsubscribed" })
  }

  // The only legitimate sender to this alias is the other side of the
  // thread — anyone else is a stranger who guessed or scraped the address.
  if (fromEmail !== expectedSenderEmail) {
    console.warn("relay/inbound: sender mismatch, dropping", { alias, from })
    // A stranger isn't either side of the thread, so no sender_side.
    await log("sender_mismatch", { threadId: thread.id })
    return NextResponse.json({ ok: true, dropped: "sender_mismatch" })
  }

  const reserved = await reserveEmailSend(supabase, DAILY_CAP)
  if (!reserved) {
    console.warn("relay/inbound: daily cap reached, dropping", { alias })
    await log("over_cap", threadLog)
    return NextResponse.json({ ok: true, dropped: "over_cap" })
  }

  try {
    await sendRelayEmail({
      to: recipientEmail,
      senderEmail: expectedSenderEmail,
      niche: thread.niche,
      subject: subject?.trim() || "Backlink exchange",
      text: text ?? "(no message body)",
      html,
      senderSite: {
        niche: senderSite.niche,
        description: senderSite.description,
        domainRating: senderSite.domain_rating,
        keywords: senderSite.keywords,
      },
    })
  } catch (error) {
    console.error("relay/inbound: send failed", error)
    await log("send_failed", threadLog)
    return NextResponse.json({ error: "server_error" }, { status: 500 })
  }

  await log("forwarded", threadLog)
  return NextResponse.json({ ok: true })
}
