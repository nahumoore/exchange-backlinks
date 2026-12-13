// Answers to the "Did your swap work out?" follow-up. Values must match the
// exchange_followups.answer check in supabase/schema.sql.
export const FOLLOWUP_ANSWERS = [
  { value: "swapped", label: "Yes, we swapped links" },
  { value: "talking", label: "We're still talking" },
  { value: "no_swap", label: "No, it didn't happen" },
] as const

export type FollowupAnswer = (typeof FOLLOWUP_ANSWERS)[number]["value"]

export const FOLLOWUP_ANSWER_VALUES = FOLLOWUP_ANSWERS.map(
  (answer) => answer.value
) as [FollowupAnswer, ...FollowupAnswer[]]

export function isFollowupAnswer(value: unknown): value is FollowupAnswer {
  return (FOLLOWUP_ANSWER_VALUES as readonly unknown[]).includes(value)
}
