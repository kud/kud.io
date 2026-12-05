import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { parseAsOf, parseDays, parseFrequency, parseWindow, sourceIdsOf } from "./city-fields.ts"

describe("parseDays", () => {
  it("reads one pattern, with or without a note", () => {
    assert.deepEqual(parseDays("Mon;Thu"), { kind: "single", days: ["Mon", "Thu"], note: undefined })
    assert.deepEqual(parseDays("Sat (subprefeitura programme)"), {
      kind: "single",
      days: ["Sat"],
      note: "subprefeitura programme",
    })
  })

  it("reads alternatives and sector-tagged patterns as alternatives, not as a grid", () => {
    assert.equal(parseDays("Tue|Fri").kind, "alternatives")
    assert.equal(parseDays("N:Wed;Sat|S:Tue;Fri").kind, "alternatives")
    assert.equal(parseDays("Mon;Wed;Fri|Tue;Thu;Sat (pilot only)").kind, "alternatives")
  })

  it("keeps prose as a note and rejects a malformed list", () => {
    assert.equal(parseDays("one of Mon|Tue|Wed|Thu|Fri|Sat by section").kind, "note")
    assert.equal(parseDays("same as above (10+ unit buildings only)").kind, "note")
    assert.equal(parseDays("Mon;Funday").kind, "invalid")
    assert.equal(parseDays("Mon; Tue").kind, "invalid")
    assert.equal(parseDays("Mon;Mon").kind, "invalid")
    assert.equal(parseDays("").kind, "none")
  })
})

describe("parseWindow", () => {
  it("reads time ranges, several joined by |", () => {
    assert.deepEqual(parseWindow("07:30-12:30|14:00-20:00"), { kind: "times", windows: ["07:30-12:30", "14:00-20:00"] })
  })

  it("keeps a sentence, rejects a bare malformed range", () => {
    assert.equal(parseWindow("06.00-07.30 (set-out window)").kind, "note")
    assert.equal(parseWindow("24h/24 (Trilib' stations)").kind, "note")
    assert.equal(parseWindow("25:00-26:00").kind, "invalid")
    assert.equal(parseWindow("6am-10am").kind, "invalid")
  })
})

describe("parseFrequency", () => {
  it("reads a number, a fraction, a range and a range with a note", () => {
    assert.deepEqual(parseFrequency("7"), { kind: "value", value: 7, note: undefined })
    assert.deepEqual(parseFrequency("0.25"), { kind: "value", value: 0.25, note: undefined })
    assert.deepEqual(parseFrequency("2-3"), { kind: "range", low: 2, high: 3, note: undefined })
    assert.deepEqual(parseFrequency("3-7 (2019 wording)"), { kind: "range", low: 3, high: 7, note: "2019 wording" })
    assert.deepEqual(parseFrequency(""), { kind: "none" })
  })

  it("rejects anything else", () => {
    for (const bad of ["twice", "0", "15", "3-2", "2-", "-3"]) assert.equal(parseFrequency(bad).kind, "invalid", bad)
  })
})

describe("parseAsOf", () => {
  it("reads a full date, a month, a year, and either with a note", () => {
    for (const ok of ["2024-06-06", "2022-05 (calendar image)", "2025", "2025-12-31"])
      assert.equal(parseAsOf(ok).kind, "dated", ok)
    assert.deepEqual(parseAsOf("2024-06-06"), { kind: "dated", year: 2024, text: "2024-06-06" })
  })

  it("reads an undated page by its access date", () => {
    assert.deepEqual(parseAsOf("undated (acc. 2026-12-04)"), {
      kind: "undated",
      year: 2026,
      text: "undated (acc. 2026-12-04)",
    })
  })

  it("rejects an impossible or unreadable date", () => {
    for (const bad of ["October", "2024-13-01", "2024-02-30", "undated", "undated (acc. 2026-13-01)"])
      assert.equal(parseAsOf(bad).kind, "invalid", bad)
  })
})

describe("sourceIdsOf", () => {
  it("splits on ;", () => {
    assert.deepEqual(sourceIdsOf("PAR-01|PAR-02"), ["PAR-01", "PAR-02"])
    // One separator for a list in a cell: ";" no longer splits, so an old list fails to resolve.
    assert.deepEqual(sourceIdsOf("PAR-01;PAR-02"), ["PAR-01;PAR-02"])
    assert.deepEqual(sourceIdsOf(""), [])
  })
})
