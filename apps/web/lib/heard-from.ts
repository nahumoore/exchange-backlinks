// Answers to the optional "How did you find us?" question asked after a
// member adds their first site. Values must match members_heard_from_check
// in supabase/schema.sql.
export const HEARD_FROM_OPTIONS = [
  { value: "google", label: "Google search" },
  { value: "chatgpt", label: "ChatGPT" },
  { value: "perplexity", label: "Perplexity" },
  { value: "claude", label: "Claude" },
  { value: "other_ai", label: "Another AI assistant" },
  { value: "community", label: "Reddit or a community" },
  { value: "friend", label: "A friend or colleague" },
  { value: "other", label: "Somewhere else" },
] as const

export type HeardFrom = (typeof HEARD_FROM_OPTIONS)[number]["value"]

export const HEARD_FROM_VALUES = HEARD_FROM_OPTIONS.map(
  (option) => option.value
) as [HeardFrom, ...HeardFrom[]]
