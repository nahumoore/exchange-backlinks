"use client"

import { useState } from "react"
import { IconArrowRight, IconCircleCheck } from "@tabler/icons-react"

import { Button } from "@workspace/ui/components/button"
import { FOLLOWUP_ANSWERS, type FollowupAnswer } from "@/lib/followups"
import { mentiohuntUrl } from "@/lib/site"

const THANKS: Record<FollowupAnswer, { title: string; body: string }> = {
  swapped: {
    title: "Nice, congrats on the new link!",
    body: "Thanks for letting us know. Matches like this one are exactly what we try to send you every week.",
  },
  talking: {
    title: "Good luck with it!",
    body: "Thanks for letting us know. Your weekly matches will keep coming in the meantime.",
  },
  no_swap: {
    title: "Thanks for letting us know",
    body: "Not every match clicks. Your next matches are already on their way.",
  },
}

export function ExchangeFeedbackForm({
  token,
  suggested,
}: {
  token: string
  /** The answer the member clicked in the email, highlighted here. */
  suggested?: FollowupAnswer
}) {
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle")
  const [answer, setAnswer] = useState<FollowupAnswer | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleAnswer(value: FollowupAnswer) {
    setError(null)
    setAnswer(value)
    setStatus("sending")
    try {
      const res = await fetch("/api/exchange-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, answer: value }),
      })
      if (!res.ok) throw new Error()
      setStatus("done")
    } catch {
      setStatus("idle")
      setError("Something went wrong saving your answer. Try again.")
    }
  }

  if (status === "done" && answer) {
    const thanks = THANKS[answer]
    return (
      <div
        role="status"
        className="mt-8 w-full rounded-xl border border-border bg-card p-6 shadow-lifted"
      >
        <span className="flex size-11 items-center justify-center rounded-lg bg-brand-tint text-brand-strong">
          <IconCircleCheck className="size-5" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-heading text-xl font-bold tracking-[-0.01em] text-ink">
          {thanks.title}
        </h2>
        <p className="mt-1.5 text-[15px] leading-6 text-ink-secondary">
          {thanks.body}
        </p>
        <div className="mt-5 border-t border-hairline pt-5">
          <p className="text-sm leading-6 text-ink-secondary">
            Want more links without the back-and-forth? Mentiohunt, the team
            behind this exchange, finds prospects, runs outreach and lands
            placements for B2B SaaS teams.
          </p>
          {/* No noreferrer: Mentiohunt's analytics must see the referral. */}
          {/* eslint-disable-next-line react/jsx-no-target-blank */}
          <a
            href={mentiohuntUrl({
              medium: "referral",
              campaign: "exchange_feedback",
              content: answer,
            })}
            target="_blank"
            rel="noopener"
            className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-strong"
          >
            See how Mentiohunt works
            <IconArrowRight className="size-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="mt-8 flex flex-col gap-3">
      {FOLLOWUP_ANSWERS.map((option) => (
        <Button
          key={option.value}
          type="button"
          size="lg"
          variant={option.value === suggested ? "default" : "outline"}
          disabled={status === "sending"}
          onClick={() => handleAnswer(option.value)}
          className="w-full"
        >
          {status === "sending" && answer === option.value
            ? "Saving…"
            : option.label}
        </Button>
      ))}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
}
