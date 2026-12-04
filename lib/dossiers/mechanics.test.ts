import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { fieldCounts, parseCsv } from "./csv.ts"
import {
  MECHANICS_COLUMNS,
  resolveMechanicsSources,
  resolveSources,
  validateMechanics,
  validateSources,
  type SourcesFile,
} from "./schema.ts"

// Synthetic rows and pages: none of this is data.
const file: SourcesFile = {
  dossier: "test",
  sources: {},
  pages_accessed: "2026-12-04",
  pages: [
    { id: "PAR-01", publisher: "Cities page", url: "https://example.org/c", title: "A cities page", date: "2026", licence: "not stated" },
  ],
  mechanics_accessed: "2026-12-04",
  mechanics: [
    { id: "PAR-01", publisher: "Mechanics page", url: "https://example.org/m1", title: "A different page", date: "2025-02", licence: "not stated" },
    { id: "STD-01", publisher: "Standards body", url: "https://example.org/m2", title: "A standard", date: "undated (acc. 2026-12-04)", licence: "paywalled", secondary: true },
  ],
}
const mech = resolveMechanicsSources(file)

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
  it("accepts a filled row that cites a page in the mechanics list", () => {
    assert.deepEqual(validateMechanics(MECHANICS_COLUMNS, [row()], mech), [])
  })

  it("rejects a wrong header", () => {
    assert.match(validateMechanics(["city", "system"], [], mech)[0], /header must be/)
  })

  it("resolves ids against the mechanics list only, never the cities pages", () => {
    // PAR-01 is a page in both lists, and a different page in each.
    assert.equal(resolveMechanicsSources(file)["PAR-01"].publisher, "Mechanics page")
    assert.equal(resolveSources(file)["PAR-01"].publisher, "Cities page")
    const problems = validateMechanics(MECHANICS_COLUMNS, [row({ source_id: "LON-09", as_of: "2025" })], mech)
    assert.match(problems[0], /"LON-09" is not in sources\.yml's mechanics list/)
  })

  it("writes a gap as 'not published', never as an empty cell", () => {
    const problems = validateMechanics(MECHANICS_COLUMNS, [row({ crew: "" })], mech)
    assert.match(problems[0], /crew is empty \(write "not published"/)
  })

  it("wants one date per source, or a single date for all of them", () => {
    const two = row({ source_id: "PAR-01|STD-01" })
    assert.deepEqual(validateMechanics(MECHANICS_COLUMNS, [{ ...two, as_of: "2025-02|undated (acc. 2026-12-04)" }], mech), [])
    assert.deepEqual(validateMechanics(MECHANICS_COLUMNS, [{ ...two, as_of: "undated (acc. 2026-12-04)" }], mech), [])
    const three = validateMechanics(MECHANICS_COLUMNS, [{ ...two, as_of: "2025|2026|2027" }], mech)
    assert.match(three[0], /as_of has 3 dates for 2 sources/)
  })

  it("reads each date as a year, 'undated' or a contract period", () => {
    for (const ok of ["2022 Q1", "2023-04 to 2025-03 plan period", "undated slide deck (PDF created 2024-05-21)", "contract period 2026-08-06 to 2028-08-05"])
      assert.deepEqual(validateMechanics(MECHANICS_COLUMNS, [row({ as_of: ok })], mech), [], ok)
    const bad = validateMechanics(MECHANICS_COLUMNS, [row({ as_of: "last week" })], mech)
    assert.match(bad[0], /must start with a year/)
  })

  it("rejects an empty or repeated source and an identical row", () => {
    assert.match(validateMechanics(MECHANICS_COLUMNS, [row({ source_id: "" })], mech)[0], /source_id is empty/)
    assert.ok(validateMechanics(MECHANICS_COLUMNS, [row({ source_id: "PAR-01|PAR-01", as_of: "2025|2025" })], mech).some((p) => /repeats a source/.test(p)))
    assert.ok(validateMechanics(MECHANICS_COLUMNS, [row(), row()], mech).some((p) => /identical row/.test(p)))
  })
})

describe("validateSources, mechanics pages", () => {
  it("accepts a well-formed list in its own namespace", () => {
    assert.deepEqual(validateSources(file), [])
  })

  it("rejects a malformed id, a repeat, a missing field and a plain-http url", () => {
    const bad: SourcesFile = {
      ...file,
      mechanics: [
        { id: "par-1", publisher: "x", url: "http://example.org", title: "t", date: "2025", licence: "not stated" },
        { id: "STD-01", publisher: "x", url: "https://example.org", title: "t", date: "2025", licence: "not stated" },
        { id: "STD-01", publisher: "", url: "https://example.org", title: "t", date: "2025", licence: "not stated" },
      ],
    }
    const problems = validateSources(bad).join("\n")
    assert.match(problems, /mechanics page par-1: id must be/)
    assert.match(problems, /mechanics page par-1: url must be https/)
    assert.match(problems, /mechanics page STD-01: id is used twice/)
    assert.match(problems, /mechanics page STD-01: publisher is missing/)
  })

  it("needs a real access date when mechanics pages are listed", () => {
    assert.match(validateSources({ ...file, mechanics_accessed: "soon" }).join("\n"), /mechanics_accessed must be YYYY-MM-DD/)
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
