import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { dataAsOf } from "./as-of.ts"

describe("dataAsOf", () => {
  it("spells a month out", () => {
    assert.equal(dataAsOf("2026-10"), "October 2026")
    assert.equal(dataAsOf("2026-12-04"), "December 2026")
  })

  it("passes free text through and tolerates nothing", () => {
    assert.equal(dataAsOf("Autumn 2026"), "Autumn 2026")
    assert.equal(dataAsOf(""), "")
    assert.equal(dataAsOf("2026-13"), "2026-13")
  })
})
