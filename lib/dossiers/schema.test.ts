import { describe, it } from "node:test"
import assert from "node:assert/strict"
import {
  CITY_COLUMNS,
  FLEET_COLUMNS,
  COVERAGE_COLUMNS,
  WORLD_COLUMNS,
  isIso3,
  numericToIso3,
  validateCities,
  validateFleet,
  validateCoverage,
  validateSources,
  validateWorld,
  type Source,
} from "./schema.ts"

const retrieved: Source = {
  publisher: "Test publisher",
  title: "Test dataset",
  url: "https://example.org/data",
  indicator: "Test indicator",
  licence: "CC BY 4.0",
  retrieved: "2026-01-02",
  sha256: "a".repeat(64),
  status: "retrieved",
}
const pending: Source = { ...retrieved, retrieved: null, sha256: null, status: "pending" }
const sources = { ok: retrieved, wait: pending }

const world = (over: Record<string, string> = {}) => ({
  iso3: "FRA",
  country: "France",
  year: "2020",
  kg_per_person_per_year: "500",
  source_id: "ok",
  ...over,
})
const coverage = (over: Record<string, string> = {}) => ({
  iso3: "FRA",
  country: "France",
  total_pct_population: "98.5",
  urban_pct_population: "",
  rural_pct_population: "",
  source_id: "ok",
  note: "The workbook gives no year for coverage values.",
  ...over,
})
const city = (over: Record<string, string> = {}) => ({
  city: "Paris",
  country_iso3: "FRA",
  stream: "residual",
  system: "kerbside_bin",
  days: "Mon;Thu",
  time_window: "06:00-10:00",
  frequency_per_week: "2",
  source_id: "ok",
  as_of: "2026-10-01",
  ...over,
})

describe("ISO 3166", () => {
  it("knows real codes, Kosovo, and not aggregates", () => {
    assert.ok(isIso3("GBR"))
    assert.ok(isIso3("XKX"))
    assert.ok(!isIso3("WLD"))
    assert.ok(!isIso3("EUU"))
  })

  it("maps a numeric id to alpha-3", () => {
    assert.equal(numericToIso3("826"), "GBR")
    assert.equal(numericToIso3("250"), "FRA")
  })
})

describe("validateWorld", () => {
  it("accepts a sourced, in-range row", () => {
    assert.deepEqual(validateWorld(WORLD_COLUMNS, [world()], sources), [])
  })

  it("accepts a header with no rows", () => {
    assert.deepEqual(validateWorld(WORLD_COLUMNS, [], sources), [])
  })

  it("fails a figure with no source_id", () => {
    assert.match(validateWorld(WORLD_COLUMNS, [world({ source_id: "" })], sources).join(), /source_id is empty/)
  })

  it("fails a figure whose source is not in sources.yml", () => {
    assert.match(validateWorld(WORLD_COLUMNS, [world({ source_id: "ghost" })], sources).join(), /not in sources.yml/)
  })

  it("fails a figure whose source has not been retrieved", () => {
    assert.match(validateWorld(WORLD_COLUMNS, [world({ source_id: "wait" })], sources).join(), /cannot back a figure/)
  })

  it("fails a bad ISO3 code, a duplicate and an impossible value", () => {
    const problems = validateWorld(
      WORLD_COLUMNS,
      [world({ iso3: "WLD" }), world(), world(), world({ iso3: "GBR", kg_per_person_per_year: "5000" })],
      sources,
    ).join("\n")
    assert.match(problems, /not an ISO 3166-1/)
    assert.match(problems, /appears twice/)
    assert.match(problems, /outside 1–3000/)
  })

  it("fails a wrong header", () => {
    assert.match(validateWorld(["iso3"], [], sources).join(), /header must be/)
  })
})

describe("validateCities", () => {
  it("accepts a sourced row", () => {
    assert.deepEqual(validateCities(CITY_COLUMNS, [city()], sources), [])
  })

  it("accepts the shapes the sources publish", () => {
    const rows = [
      // fortnightly, a fraction, a range with a note, alternatives, a rule, a sentence for a window
      city({ days: "Tue", frequency_per_week: "0.5" }),
      city({ days: "Mon;Thu|Tue;Fri", frequency_per_week: "2-3" }),
      city({ days: "N:Wed;Sat|S:Tue;Fri", frequency_per_week: "3-7 (2019 wording)" }),
      city({ days: "recycling day (dataset leaves some blank)", time_window: "set-out window after 18:00 until midnight" }),
      city({ days: "Mon;Wed;Fri|Tue;Thu;Sat (pilot only)", time_window: "07:30-12:30|14:00-20:00" }),
      city({ days: "", system: "", time_window: "", frequency_per_week: "" }),
      // twice daily, seven days
      city({ stream: "bulky", frequency_per_week: "14", days: "Mon;Tue;Wed;Thu;Fri;Sat;Sun" }),
    ]
    assert.deepEqual(validateCities(CITY_COLUMNS, rows, sources), [])
  })

  it("accepts several source ids joined by ;", () => {
    assert.deepEqual(validateCities(CITY_COLUMNS, [city({ source_id: "ok|ok2" })], { ...sources, ok2: retrieved }), [])
  })

  it("accepts a cited page as a source, and refuses a pending one", () => {
    const cited: Source = { ...retrieved, status: "cited", sha256: null }
    assert.deepEqual(validateCities(CITY_COLUMNS, [city({ source_id: "page" })], { page: cited }), [])
    assert.match(validateCities(CITY_COLUMNS, [city({ source_id: "wait" })], sources).join(), /cannot back a figure/)
  })

  it("stays strict on the source: unsourced, unknown, or one unresolved among several", () => {
    assert.match(validateCities(CITY_COLUMNS, [city({ source_id: "" })], sources).join(), /source_id is empty/)
    assert.match(validateCities(CITY_COLUMNS, [city({ source_id: "ghost" })], sources).join(), /not in sources.yml/)
    assert.match(validateCities(CITY_COLUMNS, [city({ source_id: "ok|ghost" })], sources).join(), /"ghost" is not in sources.yml/)
  })

  it("fails unknown streams and systems, and an unreadable day list", () => {
    const problems = validateCities(
      CITY_COLUMNS,
      [city({ stream: "garden", system: "magic", days: "Mon;Funday" })],
      sources,
    ).join("\n")
    assert.match(problems, /stream "garden"/)
    assert.match(problems, /system "magic"/)
    assert.match(problems, /days: .*Mon;Funday/)
  })

  it("fails a malformed time window, frequency and date", () => {
    const problems = validateCities(
      CITY_COLUMNS,
      [city({ time_window: "6am-10am", frequency_per_week: "twice", as_of: "October" })],
      sources,
    ).join("\n")
    assert.match(problems, /time_window/)
    assert.match(problems, /frequency_per_week/)
    assert.match(problems, /as_of/)
  })

  it("fails an impossible frequency or a backwards range", () => {
    assert.match(validateCities(CITY_COLUMNS, [city({ frequency_per_week: "20" })], sources).join(), /outside 0–14/)
    assert.match(validateCities(CITY_COLUMNS, [city({ frequency_per_week: "0" })], sources).join(), /outside 0–14/)
    assert.match(validateCities(CITY_COLUMNS, [city({ frequency_per_week: "3-2" })], sources).join(), /must rise/)
  })

  it("fails an identical duplicate row", () => {
    assert.match(validateCities(CITY_COLUMNS, [city(), city()], sources).join(), /identical row/)
  })
})

describe("validateSources", () => {
  const file = (source: Partial<Source>) => ({
    dossier: "x",
    sources: { a: { ...retrieved, ...source } },
  })

  it("accepts retrieved and pending sources", () => {
    assert.deepEqual(validateSources({ dossier: "x", sources }), [])
  })

  it("requires a date and a sha256 once retrieved", () => {
    const problems = validateSources(file({ retrieved: null, sha256: "xyz" })).join("\n")
    assert.match(problems, /retrieved must be/)
    assert.match(problems, /sha256 must be/)
  })

  it("refuses a pending source that claims a hash", () => {
    assert.match(validateSources(file({ status: "pending" })).join(), /pending source has no/)
  })

  it("requires the provenance fields", () => {
    assert.match(validateSources(file({ licence: "" })).join(), /licence is missing/)
  })
})

describe("validateCoverage", () => {
  const header = [...COVERAGE_COLUMNS]

  it("accepts a row with one figure and empty others", () => {
    assert.deepEqual(validateCoverage(header, [coverage(), coverage({ iso3: "ALB", urban_pct_population: "100" })], sources), [])
  })

  it("rejects out-of-range figures, a row with none, and a duplicate", () => {
    const problems = validateCoverage(
      header,
      [
        coverage({ total_pct_population: "120" }),
        coverage({ iso3: "ALB", total_pct_population: "" }),
        coverage({ iso3: "ALB", total_pct_population: "50" }),
      ],
      sources,
    )
    assert.equal(problems.length, 3)
    assert.match(problems[0], /percentage from 0 to 100/)
    assert.match(problems[1], /no coverage figure/)
    assert.match(problems[2], /appears twice/)
  })

  it("rejects a non-country code, a wrong header and an unretrieved source", () => {
    assert.equal(validateCoverage(header, [coverage({ iso3: "CHI" })], sources).length, 1)
    assert.equal(validateCoverage(["iso3"], [], sources).length, 1)
    assert.equal(validateCoverage(header, [coverage({ source_id: "wait" })], sources).length, 1)
  })
})

describe("validateSources, superseded", () => {
  it("needs the replacing source named and present", () => {
    const old: Source = { ...pending, status: "superseded", superseded_by: "ok" }
    assert.deepEqual(validateSources({ dossier: "d", sources: { old, ok: retrieved } }), [])
    assert.equal(validateSources({ dossier: "d", sources: { old: { ...old, superseded_by: "nope" }, ok: retrieved } }).length, 1)
  })
})

describe("validateFleet", () => {
  const fleet = (over: Record<string, string> = {}) => ({
    city: "Paris (citywide)",
    item: "Bennes",
    value: "540",
    unit: "vehicles",
    as_of: "2019-12-31",
    source_id: "ok",
    note: "",
    ...over,
  })
  const gap = (over: Record<string, string> = {}) =>
    fleet({ value: "", unit: "", note: "not published", source_id: "", ...over })

  it("accepts a sourced figure, a range and a decimal", () => {
    assert.deepEqual(validateFleet(FLEET_COLUMNS, [fleet(), fleet({ item: "Load", value: "6-7", unit: "t" }), fleet({ item: "Age", value: "7.5", unit: "years" })], sources), [])
  })

  it("accepts a gap labelled not published, with or without the source searched", () => {
    assert.deepEqual(validateFleet(FLEET_COLUMNS, [gap(), gap({ item: "Crew", source_id: "ok", note: "not published (on the pages opened)" })], sources), [])
  })

  it("fails an unsourced figure, a figure citing an unresolved or pending source", () => {
    assert.match(validateFleet(FLEET_COLUMNS, [fleet({ source_id: "" })], sources).join(), /source_id is empty/)
    assert.match(validateFleet(FLEET_COLUMNS, [fleet({ source_id: "ghost" })], sources).join(), /not in sources.yml/)
    assert.match(validateFleet(FLEET_COLUMNS, [fleet({ source_id: "wait" })], sources).join(), /cannot back a figure/)
  })

  it("fails a gap that does not say so, or that carries an estimate in disguise", () => {
    assert.match(validateFleet(FLEET_COLUMNS, [gap({ note: "" })], sources).join(), /not published/)
    assert.match(validateFleet(FLEET_COLUMNS, [gap({ unit: "vehicles" })], sources).join(), /gap has no unit/)
    assert.match(validateFleet(FLEET_COLUMNS, [fleet({ value: "about 500" })], sources).join(), /must be a number/)
    assert.match(validateFleet(FLEET_COLUMNS, [fleet({ unit: "" })], sources).join(), /needs a unit/)
  })

  it("fails a bad date and a duplicate", () => {
    assert.match(validateFleet(FLEET_COLUMNS, [fleet({ as_of: "recently" })], sources).join(), /as_of/)
    assert.match(validateFleet(FLEET_COLUMNS, [fleet(), fleet()], sources).join(), /identical row/)
  })
})
