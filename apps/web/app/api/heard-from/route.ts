import { NextResponse } from "next/server"
import { z } from "zod"

import { HEARD_FROM_VALUES } from "@/lib/heard-from"
import { getSupabaseAdmin } from "@/lib/supabase/admin"

const bodySchema = z.object({
  memberId: z.uuid(),
  answer: z.enum(HEARD_FROM_VALUES),
})

// POST /api/heard-from — stores the optional "How did you find us?" answer
// shown after a member adds a site. Same trust model as /api/sites (the
// verified member's id from their emailed link). First answer wins.
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 })
  }
  const { memberId, answer } = parsed.data

  const { error } = await getSupabaseAdmin()
    .from("members")
    .update({ heard_from: answer })
    .eq("id", memberId)
    .not("verified_at", "is", null)
    .is("heard_from", null)
  if (error) {
    console.error("heard-from: update failed", error)
    return NextResponse.json({ error: "server_error" }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
