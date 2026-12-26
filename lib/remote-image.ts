// Every remote image the build reads (project icons, the avatar) comes through
// here, so a host having a bad minute costs a picture and never the build. On
// 2026-12-25 GitHub's raw host answered icons with a "503 Backend.max_conn
// reached" HTML page; embedded unread, it failed three builds in a row and held
// back that evening's newsletter.
//
// - An image counts only with a 2xx status, an image content type and bytes
//   that really are one. Anything else is null, for the caller to draw without.
// - A 5xx or a network error is retried twice, a stalled request never.
// - Each image is fetched once per process and shared; a failure is forgotten,
//   so a later page may still get it.
// - A few requests run at a time. /projects alone asks for every icon at once.
// - The whole load, queue and retries included, has a deadline well inside
//   Next's 60 second limit for a page.
//
// Relative import with its extension, so `node --test` can load it directly.

import { fetchWithRetry } from "./fetch-retry.ts"

export type RemoteImage = { bytes: Buffer; type: string }

export type ImageLoaderOptions = {
  attempts?: number
  timeoutMs?: number
  baseDelayMs?: number
  deadlineMs?: number
  concurrency?: number
}

const SVG_PROLOGUE = /^(?:\uFEFF|\s+|<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!DOCTYPE\s+svg[^>[]*(?:\[[\s\S]*?\])?\s*>)*/i

// What the bytes are, whatever the URL or the server calls them.
export const imageType = (bytes: Buffer): string | null => {
  const ascii = (start: number, end: number) =>
    bytes.toString("latin1", start, end)
  if (ascii(0, 8) === "\x89PNG\r\n\x1a\n") return "image/png"
  if (ascii(0, 3) === "\xff\xd8\xff") return "image/jpeg"
  if (ascii(0, 4) === "GIF8") return "image/gif"
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp"
  if (ascii(4, 12) === "ftypavif") return "image/avif"
  const text = bytes.toString("utf8")
  return /^<svg[\s>]/i.test(text.replace(SVG_PROLOGUE, "")) &&
    /<\/svg>\s*(?:<!--[\s\S]*?-->\s*)*$/i.test(text)
    ? "image/svg+xml"
    : null
}

// Runs at most `size` jobs at once and starts the rest in order.
const limiter = (size: number) => {
  let running = 0
  const waiting: (() => void)[] = []
  return async <T>(job: () => Promise<T>): Promise<T> => {
    if (running >= size)
      await new Promise<void>((resolve) => waiting.push(resolve))
    else running++
    try {
      return await job()
    } finally {
      // A finished job hands its place straight to the next one waiting.
      const next = waiting.shift()
      if (next) next()
      else running--
    }
  }
}

export const createImageLoader = ({
  attempts = 3,
  timeoutMs = 8000,
  baseDelayMs = 1000,
  deadlineMs = 25_000,
  concurrency = 6,
}: ImageLoaderOptions = {}) => {
  const loaded = new Map<string, Promise<RemoteImage | null>>()
  const limit = limiter(concurrency)

  const request = async (src: string, signal: AbortSignal) => {
    signal.throwIfAborted()
    const res = await fetchWithRetry(
      src,
      { signal },
      { attempts, timeoutMs, baseDelayMs, maxWaitMs: 5000 },
    )
    const declared = res.headers.get("content-type") ?? "no content type"
    if (!res.ok || !declared.startsWith("image/")) {
      await res.body?.cancel()
      throw new Error(`${res.status}, ${declared}`)
    }
    const bytes = Buffer.from(await res.arrayBuffer())
    const type = imageType(bytes)
    if (!type) throw new Error(`${res.status}, ${declared}, but not an image`)
    return { bytes, type }
  }

  const load = async (src: string): Promise<RemoteImage | null> => {
    const deadline = new AbortController()
    const late = Promise.withResolvers<never>()
    const timer = setTimeout(() => {
      const error = new Error(`gave up after ${deadlineMs} ms`)
      deadline.abort(error)
      late.reject(error)
    }, deadlineMs)
    try {
      return await Promise.race([
        limit(() => request(src, deadline.signal)),
        late.promise,
      ])
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      console.warn(`image-unavailable: ${src} (${reason})`)
      loaded.delete(src)
      return null
    } finally {
      clearTimeout(timer)
    }
  }

  return (src: string): Promise<RemoteImage | null> => {
    let pending = loaded.get(src)
    if (!pending) {
      pending = load(src)
      loaded.set(src, pending)
    }
    return pending
  }
}

export const fetchImage = createImageLoader()
