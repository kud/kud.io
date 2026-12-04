// The shapes cities.csv's free-ish columns take, as published. Rows are kept as
// the sources state them (a pattern, a set of alternatives, a note), so these
// parsers read what is structured and leave the rest as a note instead of
// forcing it into a shape. The validator and the charts share them, so a chart
// plots exactly what validated.
export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const
export type Day = (typeof DAYS)[number]

const DAY = "(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)"
const PATTERN = `${DAY}(?:;${DAY})*`
// "N:Wed;Sat" is a pattern that applies to one sector (north, south).
const ALTERNATIVE = `(?:[A-Z]:)?${PATTERN}`
const STRUCTURED_DAYS = new RegExp(
  `^(${ALTERNATIVE}(?:\\|${ALTERNATIVE})*)(?: \\((.+)\\))?$`,
)

export type DaysField =
  | { kind: "none" }
  // One pattern, ready to draw on a weekly grid.
  | { kind: "single"; days: Day[]; note?: string }
  // Several patterns the source gives as alternatives (by section, by sector).
  | { kind: "alternatives"; alternatives: string[]; note?: string }
  // Prose: a rule rather than a pattern.
  | { kind: "note"; note: string }
  | { kind: "invalid"; reason: string }

export const parseDays = (field: string): DaysField => {
  if (field === "") return { kind: "none" }
  const match = STRUCTURED_DAYS.exec(field)
  if (match) {
    const alternatives = match[1].split("|")
    for (const alternative of alternatives) {
      const days = alternative.replace(/^[A-Z]:/, "").split(";")
      if (new Set(days).size !== days.length)
        return { kind: "invalid", reason: `repeats a day in "${alternative}"` }
    }
    if (alternatives.length === 1 && !/^[A-Z]:/.test(alternatives[0]))
      return { kind: "single", days: alternatives[0].split(";") as Day[], note: match[2] }
    return { kind: "alternatives", alternatives, note: match[2] }
  }
  // Prose must read as prose. A bare list with a typo ("Mon;Funday", "Mon; Tue")
  // has the look of a pattern, and is an error, not a note.
  if (!/\s/.test(field) || /^[A-Za-z]{3}\s*[;|]/.test(field))
    return { kind: "invalid", reason: `"${field}" is neither day codes (${DAYS.join(";")}, alternatives joined by |) nor a sentence` }
  return { kind: "note", note: field }
}

const TIME = "(?:[01]\\d|2[0-3]):[0-5]\\d"
const STRUCTURED_WINDOW = new RegExp(`^${TIME}-${TIME}(?:\\|${TIME}-${TIME})*$`)

export type WindowField =
  | { kind: "none" }
  | { kind: "times"; windows: string[] }
  | { kind: "note"; note: string }
  | { kind: "invalid"; reason: string }

export const parseWindow = (field: string): WindowField => {
  if (field === "") return { kind: "none" }
  if (STRUCTURED_WINDOW.test(field)) return { kind: "times", windows: field.split("|") }
  if (!/\s/.test(field))
    return { kind: "invalid", reason: `"${field}" is neither HH:MM-HH:MM (alternatives joined by |) nor a sentence` }
  return { kind: "note", note: field }
}

export type FrequencyField =
  | { kind: "none" }
  | { kind: "value"; value: number; note?: string }
  | { kind: "range"; low: number; high: number; note?: string }
  | { kind: "invalid"; reason: string }

export const MAX_PER_WEEK = 14
const NUMBER = "\\d+(?:\\.\\d+)?"
const FREQUENCY = new RegExp(`^(${NUMBER})(?:-(${NUMBER}))?(?: \\((.+)\\))?$`)

export const parseFrequency = (field: string): FrequencyField => {
  if (field === "") return { kind: "none" }
  const match = FREQUENCY.exec(field)
  if (!match)
    return { kind: "invalid", reason: `"${field}" must be a number, a range like 2-3, or empty` }
  const low = Number(match[1])
  const high = match[2] === undefined ? undefined : Number(match[2])
  for (const value of [low, high]) {
    if (value !== undefined && (value <= 0 || value > MAX_PER_WEEK))
      return { kind: "invalid", reason: `${value} is outside 0–${MAX_PER_WEEK} a week` }
  }
  if (high === undefined) return { kind: "value", value: low, note: match[3] }
  if (high <= low) return { kind: "invalid", reason: `range ${field} must rise` }
  return { kind: "range", low, high, note: match[3] }
}

// "2024-06-06", "2024-05", "2025", any of them with a trailing note, or
// "undated (acc. 2026-12-04)" for a page that shows no date of its own.
const AS_OF = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?(?: \(.+\))?$/
const UNDATED = /^undated \(acc\. (\d{4})-(\d{2})-(\d{2})\)$/

export type AsOf =
  | { kind: "dated"; year: number; text: string }
  | { kind: "undated"; year: number; text: string }
  | { kind: "invalid"; reason: string }

const validParts = (year: string, month?: string, day?: string) => {
  if (month === undefined) return true
  if (Number(month) < 1 || Number(month) > 12) return false
  if (day === undefined) return true
  const date = new Date(`${year}-${month}-${day}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.getUTCDate() === Number(day)
}

export const parseAsOf = (field: string): AsOf => {
  const undated = UNDATED.exec(field)
  if (undated)
    return validParts(undated[1], undated[2], undated[3])
      ? { kind: "undated", year: Number(undated[1]), text: field }
      : { kind: "invalid", reason: `"${field}" is not a real date` }
  const match = AS_OF.exec(field)
  if (!match || !validParts(match[1], match[2], match[3]))
    return { kind: "invalid", reason: `"${field}" must be YYYY, YYYY-MM or YYYY-MM-DD (optionally followed by a note), or "undated (acc. YYYY-MM-DD)"` }
  return { kind: "dated", year: Number(match[1]), text: field }
}

// The source ids a row cites: one, or several joined by "|", the one separator
// every CSV of a dossier uses for a list in a cell.
export const sourceIdsOf = (field: string) =>
  field.split("|").map((id) => id.trim()).filter(Boolean)
