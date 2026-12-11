// cities.csv rows, parsed once for both city charts.
import type { CsvTable } from "../csv.ts"
import {
  parseAsOf,
  parseDays,
  parseFrequency,
  parseWindow,
  sourceIdsOf,
  type AsOf,
  type DaysField,
  type FrequencyField,
  type WindowField,
} from "../city-fields.ts"
import type { Source } from "../schema.ts"

export const SYSTEM_LABEL: Record<string, string> = {
  kerbside_bin: "Kerbside bin",
  kerbside_bag: "Kerbside bag",
  drop_off: "Drop-off point",
  underground: "Underground container",
  pneumatic: "Pneumatic tube",
  door_to_door: "Door to door",
  informal: "Informal collectors",
}

export const STREAM_LABEL: Record<string, string> = {
  residual: "Residual",
  recycling: "Recycling",
  food: "Food",
  glass: "Glass",
  bulky: "Bulky",
}

export const systemLabel = (system: string) => SYSTEM_LABEL[system] ?? "System not stated"

export type CityRow = {
  city: string
  iso3: string
  stream: string
  system: string
  days: DaysField
  window: WindowField
  frequency: FrequencyField
  asOf: AsOf
  sourceIds: string[]
  // The cells exactly as published, for the table.
  raw: Record<string, string>
}

export const cityRows = (table: CsvTable): CityRow[] =>
  table.rows.map((row) => ({
    city: row.city,
    iso3: row.country_iso3,
    stream: row.stream,
    system: row.system,
    days: parseDays(row.days),
    window: parseWindow(row.time_window),
    frequency: parseFrequency(row.frequency_per_week),
    asOf: parseAsOf(row.as_of),
    sourceIds: sourceIdsOf(row.source_id),
    raw: row,
  }))

export const asOfYears = (rows: CityRow[]) => {
  const years = rows.flatMap((row) => (row.asOf.kind === "invalid" ? [] : [row.asOf.year]))
  if (years.length === 0) return "not yet loaded"
  const [low, high] = [Math.min(...years), Math.max(...years)]
  return low === high ? String(low) : `${low}–${high}`
}

// The sources a set of rows cites, each once, in the order first cited.
export const citedSources = (rows: CityRow[], sources: Record<string, Source>) => {
  const ids = [...new Set(rows.flatMap((row) => row.sourceIds))]
  return ids
    .filter((id) => sources[id])
    .map((id) => ({
      id,
      name: `${sources[id].publisher}, ${sources[id].title}`,
      url: sources[id].url,
    }))
}

export const tableRow = (row: CityRow) => [
  row.city,
  STREAM_LABEL[row.stream] ?? row.stream,
  systemLabel(row.system),
  row.raw.days || "—",
  row.raw.time_window || "—",
  row.raw.frequency_per_week || "not published",
  row.raw.as_of,
  row.sourceIds.join("; "),
]

export const TABLE_COLUMNS = [
  "City",
  "Stream",
  "System",
  "Days",
  "Time window or note",
  "Per week",
  "As of",
  "Sources",
]
