import { createHmac, timingSafeEqual } from "node:crypto"

// Signed links for "Did your swap work out?" follow-up emails:
// base64url("followup.<threadId>.<memberId>.<expiresAtMs>") + "." +
// base64url(HMAC-SHA256(payload)). Same scheme and secret as the
// unsubscribe token; the "followup." namespace keeps tokens from being
// replayed across features.

const NAMESPACE = "followup"
const DEFAULT_TTL_MS = 90 * 24 * 60 * 60 * 1000 // 90 days

function getSecret() {
  const secret = process.env.VERIFY_TOKEN_SECRET
  if (!secret) throw new Error("Missing VERIFY_TOKEN_SECRET env variable")
  return secret
}

function hmac(payload: string) {
  return createHmac("sha256", getSecret()).update(payload).digest()
}

export function signFollowupToken(
  threadId: string,
  memberId: string,
  ttlMs = DEFAULT_TTL_MS
) {
  const payload = `${NAMESPACE}.${threadId}.${memberId}.${Date.now() + ttlMs}`
  const signature = hmac(payload).toString("base64url")
  return `${Buffer.from(payload).toString("base64url")}.${signature}`
}

export function verifyFollowupToken(
  token: string
): { threadId: string; memberId: string } | null {
  const [encodedPayload, signature, ...rest] = token.split(".")
  if (!encodedPayload || !signature || rest.length > 0) return null

  let payload: string
  let provided: Buffer
  try {
    payload = Buffer.from(encodedPayload, "base64url").toString()
    provided = Buffer.from(signature, "base64url")
  } catch {
    return null
  }

  const expected = hmac(payload)
  if (provided.length !== expected.length) return null
  if (!timingSafeEqual(provided, expected)) return null

  const [namespace, threadId, memberId, expiresAt, ...extra] =
    payload.split(".")
  if (namespace !== NAMESPACE || extra.length > 0) return null
  if (!threadId || !memberId) return null
  const expiresAtMs = Number(expiresAt)
  if (!Number.isFinite(expiresAtMs) || Date.now() > expiresAtMs) return null

  return { threadId, memberId }
}
