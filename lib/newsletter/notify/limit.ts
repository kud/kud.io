// How many confirmation emails the sign-up form may send. Three limits, each
// kept where it is free to keep:
//
// - per address: an idempotency key on the send (`addressKey`). The provider
//   holds it, so it is exact whichever server instance answers.
// - per visitor and overall: counters (`createLimiter`) in a cache the server
//   instances share. That cache offers no atomic increment and may drop an
//   entry early, so these two are close, not exact.
//
// Nothing here stores or logs an address or an IP: both become keyed hashes
// first, and the counters expire with their window.

import { createHmac } from "node:crypto"
import { isIPv6 } from "node:net"

const HOUR = 3600_000

export const VISITOR_LIMIT = 5
export const OVERALL_LIMIT = 30
export const COUNTER_WINDOW = HOUR

// One email per address in each window. It must stay under the 24 hours for
// which the provider remembers an idempotency key.
export const ADDRESS_WINDOW = 6 * HOUR

export type CounterStore = {
  get(key: string): Promise<unknown>
  set(key: string, value: number, options: { ttl: number }): Promise<unknown>
}

export type Quota = { key: string; limit: number }
export type Limiter = (quotas: Quota[]) => Promise<boolean>

// The purpose keeps these hashes apart from the confirm tokens, which are
// signed with the same secret.
const fingerprint = (purpose: string, value: string, secret: string) =>
  createHmac("sha256", secret).update(`signup-limit:${purpose}:${value}`).digest("hex")

// One IPv6 subscriber usually holds a whole /64, so that is what counts as one
// visitor.
const networkOf = (raw: string) => {
  const ip = raw.trim().replace(/%.*$/, "").replace(/^::ffff:(?=\d+\.)/i, "")
  if (!isIPv6(ip)) return ip
  const [head, tail] = new URL(`http://[${ip}]`).hostname.slice(1, -1).split("::")
  const left = head ? head.split(":") : []
  if (tail === undefined) return left.slice(0, 4).join(":")
  const right = tail ? tail.split(":") : []
  const zeros = Array<string>(8 - left.length - right.length).fill("0")
  return [...left, ...zeros, ...right].slice(0, 4).join(":")
}

// Vercel sets x-real-ip itself and drops whatever the client sent under that
// name. Without it, every visitor shares one count.
export const visitorKey = (headers: Headers, secret: string) =>
  fingerprint("visitor", networkOf(headers.get("x-real-ip") ?? "unknown"), secret)

// The mailbox behind an address, for counting only: the email always goes to
// the address as typed.
const mailboxOf = (email: string) => {
  const at = email.lastIndexOf("@")
  const domain = email.slice(at + 1).replace(/^googlemail\.com$/, "gmail.com")
  const local = email.slice(0, at).replace(/(?<=.)\+.*$/, "")
  return `${domain === "gmail.com" ? local.replaceAll(".", "") : local}@${domain}`
}

export const addressKey = (email: string, secret: string, now = Date.now()) =>
  fingerprint("address", `${mailboxOf(email)}:${Math.floor(now / ADDRESS_WINDOW)}`, secret)

const readCount = async (store: CounterStore, key: string) => {
  try {
    const value = await store.get(key)
    return typeof value === "number" ? value : 0
  } catch {
    console.error("newsletter limit: shared counter unreadable")
    return 0
  }
}

const writeCount = async (store: CounterStore, key: string, value: number, ttl: number) => {
  try {
    await store.set(key, value, { ttl })
  } catch {
    console.error("newsletter limit: shared counter not written")
  }
}

// Takes one place in every quota, or in none of them. Each instance also
// counts what it let through itself: that keeps simultaneous requests honest
// on one instance, and it is what remains when the shared store fails. A
// broken cache should not close the sign-up form, and the per-address limit
// does not depend on it.
export const createLimiter = ({
  store,
  windowMs = COUNTER_WINDOW,
  now = Date.now,
}: {
  store: CounterStore
  windowMs?: number
  now?: () => number
}): Limiter => {
  const local = new Map<string, { count: number; expires: number }>()

  return async (quotas) => {
    const time = now()
    const window = Math.floor(time / windowMs)
    const expires = (window + 1) * windowMs
    const ttl = Math.ceil((expires - time) / 1000)
    for (const [key, entry] of local) if (entry.expires <= time) local.delete(key)

    const keys = quotas.map((quota) => `${quota.key}:${window}`)
    const shared = await Promise.all(keys.map((key) => readCount(store, key)))

    // From here to the last local.set nothing awaits, so requests served by
    // the same instance cannot take the same place.
    const counts = keys.map((key, i) => Math.max(local.get(key)?.count ?? 0, shared[i]))
    if (counts.some((count, i) => count >= quotas[i].limit)) return false
    keys.forEach((key, i) => local.set(key, { count: counts[i] + 1, expires }))

    await Promise.all(keys.map((key, i) => writeCount(store, key, counts[i] + 1, ttl)))
    return true
  }
}
