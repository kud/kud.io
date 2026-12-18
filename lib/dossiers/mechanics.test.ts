import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { fieldCounts, parseCsv } from "./csv.ts"
import {
  MECHANICS_COLUMNS,
  resolveSources,
  validateMechanics,
  validateSources,
  type SourcesFile,
} from "./schema.ts"

// Synthetic rows and pages: none of this is data.
const page = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  publisher: "A publisher",
  url: `https://example.org/${id.toLowerCase()}`,
  title: `Page ${id}`,
  date: "2025-02",
  licence: "not stated",
  ...over,
})
const file: SourcesFile = {
  dossier: "test",
  sources: {},
  pages_accessed: "2026-12-04",
  pages: [page("PAR-01"), page("STD-01", { date: "undated (acc. 2026-12-04)", licence: "paywalled", secondary: true })],
}
const pages = resolveSources(file)

const row = (over: Record<string, string> = {}) => ({
  city: "Testville",
  system: "Kerbside bin",
  container: "2-wheel bin",
  container_volume_l: "240",
  lift_interface: "not published",
  vehicle_body: "rear loader",
  loading_method: "bin lifter",
  crew: "not published",
  compaction: "not published",
  bin_left_how: "put out by 07:00",
  manufacturer_model: "not published",
  source_id: "PAR-01",
  as_of: "2025-02",
  note: "n/a",
  ...over,
})

describe("validateMechanics", () => {
  it("accepts a filled row that cites a page in sources.yml", () => {
    assert.deepEqual(validateMechanics(MECHANICS_COLUMNS, [row()], pages), [])
  })

  it("rejects a wrong header", () => {
    assert.match(validateMechanics(["city", "system"], [], pages)[0], /header must be/)
  })

  it("resolves its ids against the one page list, and rejects an id that is not there", () => {
    const problems = validateMechanics(MECHANICS_COLUMNS, [row({ source_id: "LON-09", as_of: "2025" })], pages)
    assert.match(problems[0], /"LON-09" is not in sources\.yml/)
  })

  it("writes a gap as 'not published', never as an empty cell", () => {
    const problems = validateMechanics(MECHANICS_COLUMNS, [row({ crew: "" })], pages)
    assert.match(problems[0], /crew is empty \(write "not published"/)
  })

  it("wants one date per source, or a single date for all of them", () => {
    const two = row({ source_id: "PAR-01|STD-01" })
    assert.deepEqual(validateMechanics(MECHANICS_COLUMNS, [{ ...two, as_of: "2025-02|undated (acc. 2026-12-04)" }], pages), [])
    assert.deepEqual(validateMechanics(MECHANICS_COLUMNS, [{ ...two, as_of: "undated (acc. 2026-12-04)" }], pages), [])
    const three = validateMechanics(MECHANICS_COLUMNS, [{ ...two, as_of: "2025|2026|2027" }], pages)
    assert.match(three[0], /as_of has 3 dates for 2 sources/)
  })

  it("reads each date as a year, 'undated' or a contract period", () => {
    for (const ok of ["2022 Q1", "2023-04 to 2025-03 plan period", "undated slide deck (PDF created 2024-05-21)", "contract period 2026-08-06 to 2028-08-05"])
      assert.deepEqual(validateMechanics(MECHANICS_COLUMNS, [row({ as_of: ok })], pages), [], ok)
    const bad = validateMechanics(MECHANICS_COLUMNS, [row({ as_of: "last week" })], pages)
    assert.match(bad[0], /must start with a year/)
  })

  it("rejects an empty or repeated source and an identical row", () => {
    assert.match(validateMechanics(MECHANICS_COLUMNS, [row({ source_id: "" })], pages)[0], /source_id is empty/)
    assert.ok(validateMechanics(MECHANICS_COLUMNS, [row({ source_id: "PAR-01|PAR-01", as_of: "2025|2025" })], pages).some((p) => /repeats a source/.test(p)))
    assert.ok(validateMechanics(MECHANICS_COLUMNS, [row(), row()], pages).some((p) => /identical row/.test(p)))
  })

  it("does not read ';' as a separator: a list must be joined by '|'", () => {
    const problems = validateMechanics(MECHANICS_COLUMNS, [row({ source_id: "PAR-01;STD-01", as_of: "2025" })], pages)
    assert.match(problems[0], /"PAR-01;STD-01" is not in sources\.yml/)
  })
})

describe("validateSources, one id space per dossier", () => {
  it("accepts a well-formed list", () => {
    assert.deepEqual(validateSources(file), [])
  })

  it("fails a duplicated id", () => {
    const bad: SourcesFile = { ...file, pages: [...(file.pages ?? []), page("PAR-01", { url: "https://example.org/another" })] }
    assert.match(validateSources(bad).join("\n"), /page PAR-01: id is used twice/)
  })

  it("fails a duplicated URL, whatever the id, and sees through case, www, a port and a trailing slash", () => {
    for (const url of ["https://example.org/par-01", "https://EXAMPLE.org/par-01/", "https://www.example.org:443/par-01"]) {
      const bad: SourcesFile = { ...file, pages: [...(file.pages ?? []), page("PAR-02", { url })] }
      assert.match(validateSources(bad).join("\n"), /page PAR-02: url is already page PAR-01/, url)
    }
    const fine: SourcesFile = { ...file, pages: [...(file.pages ?? []), page("PAR-02", { url: "https://example.org/par-01?page=2" })] }
    assert.deepEqual(validateSources(fine), [])
  })

  it("fails an id that clashes with a key under sources", () => {
    const bad: SourcesFile = {
      ...file,
      sources: { "PAR-01": { publisher: "x", title: "t", url: "https://example.org/s", indicator: "i", licence: "l", retrieved: null, sha256: null, status: "pending" } },
    }
    assert.match(validateSources(bad).join("\n"), /page PAR-01: id clashes with a key under sources/)
  })

  it("fails an id outside three capitals, a hyphen and two digits", () => {
    for (const id of ["par-01", "PAR-1", "PAR-S1", "PARI-01", "PAR-001"]) {
      const bad: SourcesFile = { ...file, pages: [page(id)] }
      assert.match(validateSources(bad).join("\n"), /id must be three capitals/, id)
    }
  })

  it("fails a missing field, a plain-http url and a missing access date", () => {
    const bad: SourcesFile = { ...file, pages_accessed: "soon", pages: [page("PAR-01", { publisher: "", url: "http://example.org/x" })] }
    const problems = validateSources(bad).join("\n")
    assert.match(problems, /page PAR-01: publisher is missing/)
    assert.match(problems, /page PAR-01: url must be https/)
    assert.match(problems, /pages_accessed must be YYYY-MM-DD/)
  })
})

describe("fieldCounts", () => {
  it("counts the raw fields of each record, quoted commas excluded", () => {
    assert.deepEqual(fieldCounts('a,b,c\n1,"x, y",3\n'), [3, 3])
  })

  it("shows a stray unquoted comma that parseCsv would hide", () => {
    const text = "a,b\n1,2\n3,4,5\n"
    assert.deepEqual(parseCsv(text).rows[1], { a: "3", b: "4" }, "the extra cell is dropped without a word")
    assert.deepEqual(fieldCounts(text), [2, 2, 3])
  })

  it("handles doubled quotes, line breaks in a cell, CRLF and a missing final newline", () => {
    assert.deepEqual(fieldCounts('a,b\r\n"say ""hi"", ok","two\nlines"\r\n1,2'), [2, 2, 2])
    assert.deepEqual(fieldCounts(""), [])
  })
})
