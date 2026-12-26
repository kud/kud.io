import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { parseCsv, toCsv } from "./csv.ts"

describe("parseCsv", () => {
  it("reads a header with no rows", () => {
    assert.deepEqual(parseCsv("a,b\n"), { header: ["a", "b"], rows: [] })
  })

  it("reads quoted commas, doubled quotes and line breaks", () => {
    const { rows } = parseCsv('a,b\n"x, y","say ""hi"""\n"two\nlines",z\n')
    assert.deepEqual(rows, [
      { a: "x, y", b: 'say "hi"' },
      { a: "two\nlines", b: "z" },
    ])
  })

  it("accepts CRLF, a BOM and a missing final newline", () => {
    const { header, rows } = parseCsv("﻿a,b\r\n1,2")
    assert.deepEqual(header, ["a", "b"])
    assert.deepEqual(rows, [{ a: "1", b: "2" }])
  })

  it("pads a short row with empty cells", () => {
    assert.deepEqual(parseCsv("a,b,c\n1\n").rows, [{ a: "1", b: "", c: "" }])
  })
})

describe("toCsv", () => {
  it("round-trips awkward cells", () => {
    const rows = [{ a: "x, y", b: 'say "hi"' }]
    assert.deepEqual(parseCsv(toCsv(["a", "b"], rows)).rows, rows)
  })
})
