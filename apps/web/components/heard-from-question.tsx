"use client"

import { useState } from "react"

import { Button } from "@workspace/ui/components/button"
import { HEARD_FROM_OPTIONS, type HeardFrom } from "@/lib/heard-from"

/** Optional one-tap "How did you find us?" shown after a site is submitted. */
export function HeardFromQuestion({
  memberId,
  onAnswered,
}: {
  memberId: string
  onAnswered: () => void
}) {
  const [answered, setAnswered] = useState(false)

  async function handleAnswer(answer: HeardFrom) {
    // Optimistic: thank immediately, the answer is nice-to-have.
    setAnswered(true)
    onAnswered()
    try {
      await fetch("/api/heard-from", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId, answer }),
      })
    } catch {
      // Ignore — never bother the member about an optional question.
    }
  }

  if (answered) {
    return (
      <p role="status" className="text-sm text-ink-secondary">
        Thanks, that helps us a lot.
      </p>
    )
  }

  return (
    <div>
      <p className="text-sm font-medium text-ink">
        One quick question: how did you find us?
      </p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {HEARD_FROM_OPTIONS.map((option) => (
          <Button
            key={option.value}
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleAnswer(option.value)}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </div>
  )
}
