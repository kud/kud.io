import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { labelOf, splitLines } from "./readout.ts"

describe("labelOf", () => {
  it("reads a one or two word label before a run of spaces", () => {
    assert.equal(labelOf("failed   Test, in npm test"), "failed")
    assert.equal(labelOf("not run  Deploy"), "not run")
  })

  it("finds none in prose or in an indented line", () => {
    assert.equal(labelOf("Tests · 2 of 3 failed"), "")
    assert.equal(labelOf("         expected 401, got 200"), "")
  })
})

describe("splitLines", () => {
  it("gives each line the column its text starts at", () => {
    assert.deepEqual(splitLines("not run  Deploy\n\n    at a.ts:1\nend\n"), [
      { text: "not run  Deploy", hang: 9 },
      { text: "", hang: 0 },
      { text: "    at a.ts:1", hang: 4 },
      { text: "end", hang: 0 },
    ])
  })
})
