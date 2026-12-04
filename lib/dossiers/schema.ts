// What a dossier's data must look like, as pure functions over parsed rows.
// The build runs them (data/dossiers/data.test.ts, wired into npm test), so a
// figure without a source, or an impossible one, fails CI rather than reaching
// a reader. Each function returns the list of problems; empty means valid.
import isoCountries from "i18n-iso-countries"

export type SourceStatus = "pending" | "retrieved" | "superseded"

export type Source = {
  publisher: string
  title: string
  url: string
  indicator: string
  licence: string
  // Null until the dataset has been fetched.
  retrieved: string | null
  sha256: string | null
  // Path of the raw download, relative to the dossier's data directory. When
  // present, the validator checks its hash against sha256.
  raw?: string
  status: SourceStatus
  // A hand-run fetch recipe (scripts/fetch-dataset.js).
  fetch?: Record<string, unknown>
  notes?: string
  // The source that replaced this one; only a superseded source carries it.
  superseded_by?: string
}

export type SourcesFile = { dossier: string; sources: Record<string, Source> }

export const STREAMS = [
  "residual",
  "recycling",
  "food",
  "glass",
  "bulky",
] as const
export const SYSTEMS = [
  "kerbside_bin",
  "kerbside_bag",
  "drop_off",
  "underground",
  "pneumatic",
  "door_to_door",
  "informal",
] as const
export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const

export const WORLD_COLUMNS = [
  "iso3",
  "country",
  "year",
  "kg_per_person_per_year",
  "source_id",
] as const

export const COVERAGE_COLUMNS = [
  "iso3",
  "country",
  "total_pct_population",
  "urban_pct_population",
  "rural_pct_population",
  "source_id",
  "note",
] as const

export const CITY_COLUMNS = [
  "city",
  "country_iso3",
  "stream",
  "system",
  "days",
  "time_window",
  "frequency_per_week",
  "source_id",
  "as_of",
] as const

// ISO 3166-1 alpha-3, plus the World Bank's user-assigned code for Kosovo.
const ISO3 = new Set([...Object.keys(isoCountries.getAlpha3Codes()), "XKX"])
export const isIso3 = (code: string) => ISO3.has(code)
export const numericToIso3 = (numeric: string) =>
  isoCountries.numericToAlpha3(numeric) ?? undefined

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const isDate = (value: string) =>
  ISO_DATE.test(value) && !Number.isNaN(Date.parse(value))

// Municipal waste generated, kg per person per year. Nothing real sits at or
// under zero, and no country approaches 3,000 kg: a figure outside this range
// is a unit or a column slip, not a finding.
export const KG_RANGE = { min: 1, max: 3000 }
export const YEAR_RANGE = { min: 1990, max: 2030 }

const checkHeader = (
  header: readonly string[],
  expected: readonly string[],
  file: string,
) =>
  header.join(",") === expected.join(",")
    ? []
    : [`${file}: header must be ${expected.join(",")}, found ${header.join(",")}`]

// A source can back a figure only once it has been fetched: a pending source
// has no retrieval date and no hash, so a row citing it is unsourced.
const checkSource = (
  id: string,
  sources: Record<string, Source>,
  where: string,
) => {
  const source = sources[id]
  if (!id) return [`${where}: source_id is empty`]
  if (!source) return [`${where}: source_id "${id}" is not in sources.yml`]
  if (source.status !== "retrieved")
    return [`${where}: source "${id}" is ${source.status}, so it cannot back a figure`]
  return []
}

export const validateSources = (file: SourcesFile) => {
  const problems: string[] = []
  const sha = /^[0-9a-f]{64}$/
  if (!file.dossier) problems.push("sources.yml: dossier is missing")
  for (const [id, source] of Object.entries(file.sources ?? {})) {
    const at = `sources.yml ${id}`
    for (const field of [
      "publisher",
      "title",
      "url",
      "indicator",
      "licence",
    ] as const)
      if (!source[field]) problems.push(`${at}: ${field} is missing`)
    if (!/^https:\/\//.test(source.url ?? ""))
      problems.push(`${at}: url must be https`)
    if (source.status === "retrieved") {
      if (!source.retrieved || !isDate(source.retrieved))
        problems.push(`${at}: retrieved must be YYYY-MM-DD`)
      if (!source.sha256 || !sha.test(source.sha256))
        problems.push(`${at}: sha256 must be 64 hex characters`)
    } else if (source.status === "pending") {
      if (source.retrieved || source.sha256)
        problems.push(`${at}: a pending source has no retrieval date or hash`)
    } else if (source.status === "superseded") {
      if (!source.superseded_by || !file.sources[source.superseded_by])
        problems.push(`${at}: a superseded source must name the source that replaced it in superseded_by`)
    } else problems.push(`${at}: status must be pending, retrieved or superseded`)
  }
  return problems
}

export const validateWorld = (
  header: readonly string[],
  rows: Record<string, string>[],
  sources: Record<string, Source>,
) => {
  const file = "waste-per-capita.csv"
  const problems = checkHeader(header, WORLD_COLUMNS, file)
  const seen = new Set<string>()
  rows.forEach((row, i) => {
    const at = `${file} row ${i + 2}`
    if (!isIso3(row.iso3)) problems.push(`${at}: "${row.iso3}" is not an ISO 3166-1 alpha-3 code`)
    if (seen.has(row.iso3)) problems.push(`${at}: ${row.iso3} appears twice`)
    seen.add(row.iso3)
    if (!row.country) problems.push(`${at}: country is empty`)
    const year = Number(row.year)
    if (!Number.isInteger(year) || year < YEAR_RANGE.min || year > YEAR_RANGE.max)
      problems.push(`${at}: year "${row.year}" is outside ${YEAR_RANGE.min}–${YEAR_RANGE.max}`)
    const kg = Number(row.kg_per_person_per_year)
    if (row.kg_per_person_per_year === "" || !Number.isFinite(kg) || kg < KG_RANGE.min || kg > KG_RANGE.max)
      problems.push(`${at}: kg_per_person_per_year "${row.kg_per_person_per_year}" is outside ${KG_RANGE.min}–${KG_RANGE.max}`)
    problems.push(...checkSource(row.source_id, sources, at))
  })
  return problems
}

// Share of the population whose waste is collected, as a percentage. Each of
// the three figures may be empty (the sheet has none); a row needs at least one.
const COVERAGE_FIELDS = [
  "total_pct_population",
  "urban_pct_population",
  "rural_pct_population",
] as const

export const validateCoverage = (
  header: readonly string[],
  rows: Record<string, string>[],
  sources: Record<string, Source>,
) => {
  const file = "collection-coverage.csv"
  const problems = checkHeader(header, COVERAGE_COLUMNS, file)
  const seen = new Set<string>()
  rows.forEach((row, i) => {
    const at = `${file} row ${i + 2}`
    if (!isIso3(row.iso3)) problems.push(`${at}: "${row.iso3}" is not an ISO 3166-1 alpha-3 code`)
    if (seen.has(row.iso3)) problems.push(`${at}: ${row.iso3} appears twice`)
    seen.add(row.iso3)
    if (!row.country) problems.push(`${at}: country is empty`)
    for (const field of COVERAGE_FIELDS) {
      const raw = row[field]
      if (raw === "") continue
      const value = Number(raw)
      if (!Number.isFinite(value) || value < 0 || value > 100)
        problems.push(`${at}: ${field} "${raw}" must be a percentage from 0 to 100, or empty`)
    }
    if (COVERAGE_FIELDS.every((field) => row[field] === ""))
      problems.push(`${at}: ${row.iso3} has no coverage figure, so the row should not exist`)
    problems.push(...checkSource(row.source_id, sources, at))
  })
  return problems
}

export const parseDays = (days: string) =>
  days.split(";").map((day) => day.trim()).filter(Boolean)

const WINDOW = /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/

export const validateCities = (
  header: readonly string[],
  rows: Record<string, string>[],
  sources: Record<string, Source>,
) => {
  const file = "cities.csv"
  const problems = checkHeader(header, CITY_COLUMNS, file)
  const seen = new Set<string>()
  rows.forEach((row, i) => {
    const at = `${file} row ${i + 2}`
    if (!row.city) problems.push(`${at}: city is empty`)
    if (!isIso3(row.country_iso3)) problems.push(`${at}: "${row.country_iso3}" is not an ISO 3166-1 alpha-3 code`)
    if (!(STREAMS as readonly string[]).includes(row.stream))
      problems.push(`${at}: stream "${row.stream}" is not one of ${STREAMS.join(", ")}`)
    if (!(SYSTEMS as readonly string[]).includes(row.system))
      problems.push(`${at}: system "${row.system}" is not one of ${SYSTEMS.join(", ")}`)
    const key = `${row.city}|${row.stream}|${row.system}`
    if (seen.has(key)) problems.push(`${at}: ${row.city} / ${row.stream} / ${row.system} appears twice`)
    seen.add(key)
    const days = parseDays(row.days)
    const bad = days.filter((day) => !(DAYS as readonly string[]).includes(day))
    if (bad.length) problems.push(`${at}: days has unknown codes ${bad.join(", ")} (use ${DAYS.join(";")})`)
    if (new Set(days).size !== days.length) problems.push(`${at}: days repeats a day`)
    if (row.time_window && !WINDOW.test(row.time_window))
      problems.push(`${at}: time_window "${row.time_window}" must be HH:MM-HH:MM`)
    const frequency = Number(row.frequency_per_week)
    if (row.frequency_per_week === "" || !Number.isFinite(frequency) || frequency <= 0 || frequency > 14)
      problems.push(`${at}: frequency_per_week "${row.frequency_per_week}" must be a number above 0 and at most 14`)
    // A weekly pattern with listed days has to agree with its own count; a
    // fortnightly service (under 1 a week) lists the day it falls on.
    if (days.length > 0 && frequency >= 1 && frequency !== days.length)
      problems.push(`${at}: frequency_per_week ${frequency} disagrees with ${days.length} listed day(s)`)
    if (!isDate(row.as_of)) problems.push(`${at}: as_of "${row.as_of}" must be YYYY-MM-DD`)
    problems.push(...checkSource(row.source_id, sources, at))
  })
  return problems
}
