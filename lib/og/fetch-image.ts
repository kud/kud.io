import { fetchWithRetry, type RetryOptions } from "../fetch-retry.ts"

// The bytes of a remote image, or a throw. A host that answers 503 still sends
// a body, an HTML page, and drawing that as an SVG failed the whole build
// (2026-12-25). Short waits: a card has Next's 60 second page limit to meet.
export const fetchImage = async (src: string, options: RetryOptions = {}) => {
  const res = await fetchWithRetry(src, undefined, {
    attempts: 3,
    timeoutMs: 8000,
    maxWaitMs: 5000,
    ...options,
  })
  if (!res.ok) throw new Error(`${src} answered ${res.status}`)
  return Buffer.from(await res.arrayBuffer())
}
