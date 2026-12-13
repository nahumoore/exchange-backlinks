import { NextResponse } from "next/server"

import { type FollowupSend, sendFollowupEmails } from "@/lib/email"
import {
  DIGEST_DAILY_CAP,
  reserveEmailSends,
  todaysUsage,
} from "@/lib/email-budget"
import { signFollowupToken } from "@/lib/followup-token"
import { FOLLOWUP_ANSWERS } from "@/lib/followups"
import { SITE_URL } from "@/lib/site"
import { getSupabaseAdmin } from "@/lib/supabase/admin"
import { signUnsubscribeToken } from "@/lib/unsubscribe-token"

// Ask about a swap two weeks after the first relayed message: long enough to
// have agreed and published, recent enough to remember.
const FOLLOWUP_MIN_AGE = "14 days"
const MAX_FOLLOWUPS_PER_RUN = 25

type DueFollowup = {
  thread_id: string
  member_id: string
  email: string
  niche: string
  first_contact_at: string
}

// POST /api/followups/run — triggered by the mail worker's weekday cron right
// after the digest. Emails the member who made first contact on a relay
// thread and asks whether the swap happened. Shares the digest's send budget,
// so relay forwards always keep their headroom.
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET
  const auth = request.headers.get("authorization")
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 403 })
  }

  const supabase = getSupabaseAdmin()
  const budget = Math.min(
    DIGEST_DAILY_CAP - (await todaysUsage(supabase)),
    MAX_FOLLOWUPS_PER_RUN
  )
  if (budget <= 0) {
    return NextResponse.json({ sent: 0, budgetRemaining: 0 })
  }

  const { data: dueRows, error: dueError } = await supabase.rpc(
    "due_exchange_followups",
    { p_min_age: FOLLOWUP_MIN_AGE, p_limit: budget }
  )
  if (dueError) {
    console.error("followups/run: due lookup failed", dueError)
    return NextResponse.json({ error: "server_error" }, { status: 500 })
  }
  const due = (dueRows ?? []) as DueFollowup[]
  if (due.length === 0) return NextResponse.json({ sent: 0 })

  const granted = await reserveEmailSends(
    supabase,
    DIGEST_DAILY_CAP,
    due.length
  )
  const toSend = due.slice(0, granted)
  if (toSend.length === 0) return NextResponse.json({ sent: 0 })

  // Claim the threads before sending: a retried or overlapping run then
  // can't ask the same question twice. A failed send just means that
  // thread is never asked, which is the safer failure.
  const { data: claimed, error: claimError } = await supabase
    .from("exchange_followups")
    .upsert(
      toSend.map((row) => ({
        thread_id: row.thread_id,
        member_id: row.member_id,
      })),
      { onConflict: "thread_id", ignoreDuplicates: true }
    )
    .select("thread_id")
  if (claimError) {
    console.error("followups/run: claim failed", claimError)
    return NextResponse.json({ error: "server_error" }, { status: 500 })
  }
  const claimedIds = new Set((claimed ?? []).map((row) => row.thread_id))

  const sends: FollowupSend[] = toSend
    .filter((row) => claimedIds.has(row.thread_id))
    .map((row) => {
      const token = signFollowupToken(row.thread_id, row.member_id)
      return {
        to: row.email,
        niche: row.niche,
        firstContactAt: new Date(row.first_contact_at),
        answerLinks: FOLLOWUP_ANSWERS.map((answer) => ({
          label: answer.label,
          url: `${SITE_URL}/exchange-feedback?t=${token}&a=${answer.value}`,
        })),
        unsubscribeUrl: `${SITE_URL}/unsubscribe?t=${signUnsubscribeToken(row.member_id)}`,
      }
    })

  await sendFollowupEmails(sends)

  return NextResponse.json({ sent: sends.length })
}
