// When the hand-off run (.github/workflows/newsletter-handoff.yml) should look
// for a Ready edition, wait, or give up. Pure, so it is tested; the Notion
// calls live in scripts/newsletter-handoff.js.
//
// GitHub starts scheduled runs hours late. A run aimed at the evening arrives
// at night; one started in the afternoon can wait for the evening instead.

const MINUTE = 60_000

// London wall-clock minutes. A run started inside the window waits; one
// started outside looks once and stops.
export const WINDOW_OPENS = 13 * 60 + 30
export const EDITOR_STARTS = 18 * 60 + 30
export const WINDOW_CLOSES = 22 * 60

// Hosted runners kill a job at six hours: stop cleanly before that.
export const MAX_WAIT_MS = 340 * MINUTE
export const POLL_MS = 2 * MINUTE
export const IDLE_POLL_MS = 15 * MINUTE
export const MAX_FAILED_LOOKS = 5

const london = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

export const londonMinutes = (at: number) => {
  const [hours, minutes] = london.format(at).split(":").map(Number)
  return hours * 60 + minutes
}

// Milliseconds until the next look, or null when the run is over.
export const nextLook = (now: number, startedAt: number): number | null => {
  const minutes = londonMinutes(now)
  if (minutes < WINDOW_OPENS || minutes >= WINDOW_CLOSES) return null
  const wait =
    minutes < EDITOR_STARTS
      ? Math.min(IDLE_POLL_MS, (EDITOR_STARTS - minutes) * MINUTE)
      : POLL_MS
  return now + wait - startedAt > MAX_WAIT_MS ? null : wait
}

// The dates that are Ready, or none once the window closes. A failed look is
// retried; it only ends the run when it keeps failing or was the last one.
export const waitForReady = async (io: {
  look: () => Promise<string[]>
  now: () => number
  sleep: (ms: number) => Promise<void>
  log: (message: string) => void
}): Promise<string[]> => {
  const startedAt = io.now()
  let failed = 0
  for (;;) {
    let failure: unknown = null
    try {
      const dates = await io.look()
      if (dates.length) return dates
      failed = 0
    } catch (error) {
      failure = error
      failed++
      io.log(`look failed (${failed} in a row)`)
    }
    const wait = nextLook(io.now(), startedAt)
    if (failure && (wait === null || failed >= MAX_FAILED_LOOKS)) throw failure
    if (wait === null) return []
    await io.sleep(wait)
  }
}
