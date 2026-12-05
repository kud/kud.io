import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { latestPerCountry, toWorldRows } from "./wb-indicator.js"

// SYNTHETIC payload in the API's documented shape. Not a real measurement.
const record = (iso3, name, date, value) => ({
  indicator: { id: "TEST.IND", value: "synthetic" },
  country: { id: iso3.slice(0, 2), value: name },
  countryiso3code: iso3,
  date: String(date),
  value,
})
const pages = [
  [{ page: 1, pages: 2 }, [record("FRA", "France", 2020, 100), record("FRA", "France", 2022, 110), record("WLD", "World", 2022, 999)]],
  [{ page: 2, pages: 2 }, [record("FRA", "France", 2021, null), record("GBR", "United Kingdom", 2019, 50.04), record("ESP", "Spain", 2022, null)]],
]
const isCountry = (iso3) => iso3 !== "WLD"

describe("latestPerCountry", () => {
  const latest = latestPerCountry(pages, isCountry)

  it("keeps each country's most recent non-null value and its year, across pages", () => {
    assert.deepEqual(latest.find((row) => row.iso3 === "FRA"), { iso3: "FRA", country: "France", year: 2022, kg: 110 })
  })

  it("drops aggregates and countries with no value at all", () => {
    assert.deepEqual(latest.map((row) => row.iso3), ["FRA", "GBR"])
  })
})

describe("toWorldRows", () => {
  it("writes the CSV's columns, rounded to a tenth", () => {
    assert.deepEqual(toWorldRows(latestPerCountry(pages, isCountry), "src")[1], {
      iso3: "GBR",
      country: "United Kingdom",
      year: "2019",
      kg_per_person_per_year: "50",
      source_id: "src",
    })
  })
})
