import { NextResponse } from "next/server"
import { z } from "zod"

import { verifyFollowupToken } from "@/lib/followup-token"
import { FOLLOWUP_ANSWER_VALUES } from "@/lib/followups"
import { getSupabaseAdmin } from "@/lib/supabase/admin"

const bodySchema = z.object({
  token: z.string().min(1),
  answer: z.enum(FOLLOWUP_ANSWER_VALUES),
})

// POST /api/exchange-feedback — records the answer to a "Did your swap work
// out?" follow-up. Only reachable via a click on the /exchange-feedback page
// (never on GET), so link scanners that prefetch email links can't answer
// for the member. Later answers overwrite earlier ones (e.g. "still talking"
// → "swapped").
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 })
  }

  const verified = verifyFollowupToken(parsed.data.token)
  if (!verified) {
    return NextResponse.json({ error: "invalid_token" }, { status: 400 })
  }

  const { data, error } = await getSupabaseAdmin()
    .from("exchange_followups")
    .update({
      answer: parsed.data.answer,
      answered_at: new Date().toISOString(),
    })
    .eq("thread_id", verified.threadId)
    .eq("member_id", verified.memberId)
    .select("thread_id")
  if (error) {
    console.error("exchange-feedback: update failed", error)
    return NextResponse.json({ error: "server_error" }, { status: 500 })
  }
  if (!data || data.length === 0) {
    return NextResponse.json({ error: "not_found" }, { status: 404 })
  }

  return NextResponse.json({ ok: true })
}
