import type { Metadata } from "next"
import Link from "next/link"
import { IconArrowLeft } from "@tabler/icons-react"

import { Button } from "@workspace/ui/components/button"
import { ExchangeFeedbackForm } from "@/components/exchange-feedback-form"
import { FormPageHeading, FormPageShell } from "@/components/form-page-shell"
import { verifyFollowupToken } from "@/lib/followup-token"
import { isFollowupAnswer } from "@/lib/followups"
import { getSupabaseAdmin } from "@/lib/supabase/admin"

export const metadata: Metadata = {
  title: "Did your swap work out?",
  robots: {
    index: false,
    follow: false,
  },
}

// Landing page for the follow-up email's answer links. The answer is only
// saved when the member clicks here (a POST), never on page load, so email
// link scanners can't answer for them.
export default async function ExchangeFeedbackPage(
  props: PageProps<"/exchange-feedback">
) {
  const { t, a } = await props.searchParams
  const token = typeof t === "string" ? t : undefined
  const verified = token ? verifyFollowupToken(token) : null

  let followup: { niche: string } | null = null
  if (verified) {
    const { data } = await getSupabaseAdmin()
      .from("exchange_followups")
      .select("relay_threads(niche)")
      .eq("thread_id", verified.threadId)
      .eq("member_id", verified.memberId)
      .maybeSingle<{ relay_threads: { niche: string } | null }>()
    if (data?.relay_threads) followup = { niche: data.relay_threads.niche }
  }

  if (!token || !followup) {
    return (
      <FormPageShell>
        <FormPageHeading eyebrow="Link invalid" title="This link doesn't work">
          We couldn&apos;t match this link to one of your swaps. It may have
          been cut off by your email client, or it has expired.
        </FormPageHeading>
        <Button
          size="lg"
          variant="outline"
          className="mt-8"
          nativeButton={false}
          render={<Link href="/" />}
        >
          <IconArrowLeft data-icon="inline-start" />
          Back home
        </Button>
      </FormPageShell>
    )
  }

  return (
    <FormPageShell>
      <FormPageHeading eyebrow="Quick check-in" title="Did your swap work out?">
        A couple of weeks ago you contacted a {followup.niche} site through the
        exchange. Did you end up swapping links? Tap your answer to save it.
      </FormPageHeading>
      <ExchangeFeedbackForm
        token={token}
        suggested={isFollowupAnswer(a) ? a : undefined}
      />
    </FormPageShell>
  )
}
