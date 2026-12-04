// What a dossier's data must look like, as pure functions over parsed rows.
// The build runs them (data/dossiers/data.test.ts, wired into npm test), so a
// figure without a source, or an impossible one, fails CI rather than reaching
// a reader. Each function returns the list of problems; empty means valid.
import isoCountries from "i18n-iso-countries"
import {
  parseAsOf,
  parseDays,
  parseFrequency,
  parseWindow,
  sourceIdsOf,
} from "./city-fields.ts"

export { DAYS, parseDays } from "./city-fields.ts"

export type SourceStatus = "pending" | "retrieved" | "superseded" | "cited"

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
  // The page's own date, as it states it (cited pages only).
  date?: string
  // Press or trade coverage that a row does not rest on alone.
  secondary?: boolean
}

// A page, PDF or endpoint read by hand and cited rather than downloaded: it has
// a publisher, a URL, a title, its own date and a licence, and no sha256,
// because there is no file to hash. All were read on pages_accessed.
export type Page = {
  id: string
  publisher: string
  url: string
  title: string
  date: string
  licence: string
  secondary?: boolean
}

export type SourcesFile = {
  dossier: string
  sources: Record<string, Source>
  pages_accessed?: string
  pages?: Page[]
}

// Downloaded datasets and cited pages as one lookup, by id.
export const resolveSources = (file: SourcesFile): Record<string, Source> => ({
  ...file.sources,
  ...Object.fromEntries(
    (file.pages ?? []).map((page) => [
      page.id,
      {
        publisher: page.publisher,
        title: page.title,
        url: page.url,
        indicator: page.title,
        licence: page.licence,
        retrieved: file.pages_accessed ?? null,
        sha256: null,
        status: "cited" as const,
        date: page.date,
        secondary: page.secondary,
      },
    ]),
  ),
})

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

export const FLEET_COLUMNS = [
  "city",
  "item",
  "value",
  "unit",
  "as_of",
  "source_id",
  "note",
] as const

export const MECHANICS_COLUMNS = [
  "city",
  "system",
  "container",
  "container_volume_l",
  "lift_interface",
  "vehicle_body",
  "loading_method",
  "crew",
  "compaction",
  "bin_left_how",
  "manufacturer_model",
  "source_id",
  "as_of",
  "note",
] as const

export const LEFT_BEHIND_COLUMNS = [
  "city",
  "system",
  "set_out",
  "taken_back",
  "who_puts_it_back",
  "stays_on_street",
  "source_id",
  "as_of",
  "note",
] as const

// What is still on the street once the truck has gone. A fixed vocabulary, so
// the chart can count it and a mistyped value fails the build.
export const STAYS = ["nothing", "the bin", "a container", "a pit"] as const

export const LIFT_INTERFACE_COLUMNS = [
  "city",
  "interface",
  "status",
  "covers",
  "source_id",
  "as_of",
] as const

// "named": a city source names the interface. "specification": only a contract
// specification does, which is not proof of what is in service. "not published":
// the pages read do not say.
export const LIFT_STATUSES = ["named", "specification", "not published"] as const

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

// A source can back a figure only once it has been read: a pending or
// superseded source has no retrieval and no hash, so a row citing it is
// unsourced. A row may cite several sources, joined by "|", and every one of
// them has to resolve.
const checkSource = (
  field: string,
  sources: Record<string, Source>,
  where: string,
) => {
  const ids = sourceIdsOf(field)
  if (ids.length === 0) return [`${where}: source_id is empty`]
  return ids.flatMap((id) => {
    const source = sources[id]
    if (!source) return [`${where}: source_id "${id}" is not in sources.yml`]
    if (source.status !== "retrieved" && source.status !== "cited")
      return [`${where}: source "${id}" is ${source.status}, so it cannot back a figure`]
    return []
  })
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
  problems.push(...validatePages(file))
  return problems
}

// One id space per dossier: a page id is three capitals, a hyphen and two digits
// (PAR-01), names one page across every CSV, and is frozen once the dossier is
// published. A page is listed once, so two ids never share a URL.
const PAGE_ID = /^[A-Z]{3}-\d{2}$/

// The comparison ignores what does not change the page: case, a leading www.,
// a default port and a trailing slash.
const sameUrl = (url: string) => {
  try {
    const u = new URL(url)
    return `${u.protocol}//${u.host.replace(/^www\./, "").replace(/:443$/, "")}${u.pathname.replace(/\/$/, "")}${u.search}`.toLowerCase()
  } catch {
    return url.toLowerCase()
  }
}

const validatePages = (file: SourcesFile) => {
  const problems: string[] = []
  const pages = file.pages ?? []
  if (pages.length > 0 && !isDate(file.pages_accessed ?? ""))
    problems.push("sources.yml: pages_accessed must be YYYY-MM-DD when pages are listed")
  const ids = new Set<string>()
  const urls = new Map<string, string>()
  for (const page of pages) {
    const at = `sources.yml page ${page.id}`
    if (!page.id) problems.push("sources.yml: a page has no id")
    else if (!PAGE_ID.test(page.id))
      problems.push(`${at}: id must be three capitals, a hyphen and two digits (PAR-01)`)
    if (ids.has(page.id)) problems.push(`${at}: id is used twice`)
    if (page.id in (file.sources ?? {}))
      problems.push(`${at}: id clashes with a key under sources`)
    ids.add(page.id)
    for (const field of ["publisher", "title", "url", "date", "licence"] as const)
      if (!page[field]) problems.push(`${at}: ${field} is missing`)
    if (!/^https:\/\//.test(page.url ?? "")) problems.push(`${at}: url must be https`)
    if (page.url) {
      const key = sameUrl(page.url)
      const first = urls.get(key)
      if (first !== undefined)
        problems.push(`${at}: url is already page ${first}; a page is listed once, under one id`)
      else urls.set(key, page.id)
    }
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

// Rows keep what the sources publish (see city-fields.ts): days may be one
// pattern, alternatives joined by "|", or a sentence; a time window may be a
// time range or a sentence; a frequency may be a number, a range, or empty
// ("not published"). What cannot be read as any of those is an error. The one
// strict rule is the source: every id a row cites has to resolve.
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
    // A system the sources do not name (a bulky pick-up by appointment) is empty.
    if (row.system !== "" && !(SYSTEMS as readonly string[]).includes(row.system))
      problems.push(`${at}: system "${row.system}" is not one of ${SYSTEMS.join(", ")} (or empty)`)
    const key = [...CITY_COLUMNS].map((column) => row[column]).join("\u0000")
    if (seen.has(key)) problems.push(`${at}: an identical row already exists`)
    seen.add(key)
    for (const [field, parsed] of [
      ["days", parseDays(row.days)],
      ["time_window", parseWindow(row.time_window)],
      ["frequency_per_week", parseFrequency(row.frequency_per_week)],
      ["as_of", parseAsOf(row.as_of)],
    ] as const)
      if (parsed.kind === "invalid") problems.push(`${at}: ${field}: ${parsed.reason}`)
    problems.push(...checkSource(row.source_id, sources, at))
  })
  return problems
}

// One row per published figure, or per published gap. A figure needs a number
// (or a range "7-22"), a unit and a source that has been read. A gap has no
// value and says "not published" in its note, so the chart can label it; it may
// cite the source that was searched, and never carries an estimate.
const FLEET_VALUE = /^\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?$/

export const validateFleet = (
  header: readonly string[],
  rows: Record<string, string>[],
  sources: Record<string, Source>,
) => {
  const file = "fleet.csv"
  const problems = checkHeader(header, FLEET_COLUMNS, file)
  const seen = new Set<string>()
  rows.forEach((row, i) => {
    const at = `${file} row ${i + 2}`
    if (!row.city) problems.push(`${at}: city is empty`)
    if (!row.item) problems.push(`${at}: item is empty`)
    const key = [...FLEET_COLUMNS].map((column) => row[column]).join("\u0000")
    if (seen.has(key)) problems.push(`${at}: an identical row already exists`)
    seen.add(key)
    const asOf = parseAsOf(row.as_of)
    if (asOf.kind === "invalid") problems.push(`${at}: as_of: ${asOf.reason}`)
    if (row.value === "") {
      if (!row.note.startsWith("not published"))
        problems.push(`${at}: a row with no value must have a note starting "not published"`)
      if (row.unit !== "") problems.push(`${at}: a gap has no unit`)
      // A gap may name the source that was searched; if it does, it must resolve.
      if (row.source_id !== "") problems.push(...checkSource(row.source_id, sources, at))
    } else {
      if (!FLEET_VALUE.test(row.value))
        problems.push(`${at}: value "${row.value}" must be a number or a range like 7-22`)
      if (row.unit === "") problems.push(`${at}: a figure needs a unit`)
      problems.push(...checkSource(row.source_id, sources, at))
    }
  })
  return problems
}

// How a bin, bag or container is lifted, emptied and left, one row per system
// in a city (or per generic mechanism, city "(generic)"). Every cell is filled:
// what the sources do not publish is written "not published" (or "n/a" where a
// column does not apply), never left empty and never estimated. A row cites its
// sources joined by "|", and every one must be a page in sources.yml. as_of is the date each cited page states, joined by "|" in
// the same order; a single value stands for all of them (a shared "undated
// (acc. ...)", for instance), and otherwise the counts must match.
const MECHANICS_AS_OF = /^(\d{4}|undated\b|contract period \d{4})/

// The cited pages of a hand-researched row and the date each states. source_id
// joins ids with "|"; as_of joins one date per id, in order, or is a single date
// for all of them. Every id must be a page in sources.yml.
const checkPagesAndDates = (
  row: Record<string, string>,
  sources: Record<string, Source>,
  at: string,
) => {
  const problems: string[] = []
  const ids = (row.source_id ?? "").split("|").map((id) => id.trim()).filter(Boolean)
  if (ids.length === 0) problems.push(`${at}: source_id is empty`)
  for (const id of ids)
    if (!sources[id]) problems.push(`${at}: source_id "${id}" is not in sources.yml`)
  if (new Set(ids).size !== ids.length) problems.push(`${at}: source_id repeats a source`)

  const dates = (row.as_of ?? "").split("|").map((date) => date.trim())
  if (dates.length !== 1 && dates.length !== ids.length)
    problems.push(`${at}: as_of has ${dates.length} dates for ${ids.length} sources (give one per source, in order, or a single date for all)`)
  for (const date of dates)
    if (!MECHANICS_AS_OF.test(date))
      problems.push(`${at}: as_of "${date}" must start with a year, "undated" or "contract period"`)
  return problems
}

const checkFilled = (
  row: Record<string, string>,
  columns: readonly string[],
  at: string,
) =>
  columns
    .filter((column) => (row[column] ?? "").trim() === "")
    .map((column) => `${at}: ${column} is empty (write "not published", or "not applicable" where it does not apply)`)

export const validateMechanics = (
  header: readonly string[],
  rows: Record<string, string>[],
  sources: Record<string, Source>,
) => {
  const file = "mechanics.csv"
  const problems = checkHeader(header, MECHANICS_COLUMNS, file)
  const seen = new Set<string>()
  rows.forEach((row, i) => {
    const at = `${file} row ${i + 2}`
    problems.push(...checkFilled(row, MECHANICS_COLUMNS, at))
    const key = [...MECHANICS_COLUMNS].map((column) => row[column]).join("\u0000")
    if (seen.has(key)) problems.push(`${at}: an identical row already exists`)
    seen.add(key)
    problems.push(...checkPagesAndDates(row, sources, at))
  })
  return problems
}

// How a bin is left, one row per place: the rule for setting it out, the rule
// for taking it back, who does it, and what remains on the street. Every cell is
// filled (a gap is "not published", a rule that does not apply is "not
// applicable"), and a place appears once, so the matrix stays one row each.
export const validateLeftBehind = (
  header: readonly string[],
  rows: Record<string, string>[],
  sources: Record<string, Source>,
) => {
  const file = "left-behind.csv"
  const problems = checkHeader(header, LEFT_BEHIND_COLUMNS, file)
  const cities = new Set<string>()
  rows.forEach((row, i) => {
    const at = `${file} row ${i + 2}`
    problems.push(...checkFilled(row, LEFT_BEHIND_COLUMNS, at))
    if (cities.has(row.city)) problems.push(`${at}: ${row.city} appears twice; the matrix has one row per place`)
    cities.add(row.city)
    if (!(STAYS as readonly string[]).includes(row.stays_on_street))
      problems.push(`${at}: stays_on_street "${row.stays_on_street}" is not one of ${STAYS.join(", ")}`)
    problems.push(...checkPagesAndDates(row, sources, at))
  })
  return problems
}

// Which lift interface a place names, if any. A place with several (New York
// names two) has a row each; a place that names none has one row, status "not
// published", whose "covers" says what the pages read do and do not say.
export const validateLiftInterface = (
  header: readonly string[],
  rows: Record<string, string>[],
  sources: Record<string, Source>,
) => {
  const file = "lift-interface.csv"
  const problems = checkHeader(header, LIFT_INTERFACE_COLUMNS, file)
  const seen = new Set<string>()
  const gaps = new Set<string>()
  const named = new Set<string>()
  rows.forEach((row, i) => {
    const at = `${file} row ${i + 2}`
    problems.push(...checkFilled(row, LIFT_INTERFACE_COLUMNS, at))
    const key = `${row.city}\u0000${row.interface}`
    if (seen.has(key)) problems.push(`${at}: ${row.city} lists "${row.interface}" twice`)
    seen.add(key)
    if (!(LIFT_STATUSES as readonly string[]).includes(row.status))
      problems.push(`${at}: status "${row.status}" is not one of ${LIFT_STATUSES.join(", ")}`)
    const gap = row.status === "not published"
    if (gap !== (row.interface === "not published"))
      problems.push(`${at}: interface is "not published" exactly when status is "not published"`)
    ;(gap ? gaps : named).add(row.city)
    problems.push(...checkPagesAndDates(row, sources, at))
  })
  for (const city of gaps)
    if (named.has(city)) problems.push(`${file}: ${city} is both "not published" and named; keep one`)
  return problems
}
