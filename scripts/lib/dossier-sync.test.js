import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { chartFence, kindOf, restoreFootnotes } from "./dossier-sync.js"

const page = (kind) => ({ properties: { Kind: kind === undefined ? undefined : { select: kind } } })

describe("kindOf", () => {
  it("sends only Kind = Dossier to the dossiers", () => {
    assert.equal(kindOf(page({ name: "Dossier" })), "dossier")
  })

  it("keeps Blog, an empty select, a missing property and an unknown value on the blog", () => {
    assert.equal(kindOf(page({ name: "Blog" })), "blog")
    assert.equal(kindOf(page(null)), "blog")
    assert.equal(kindOf(page(undefined)), "blog")
    assert.equal(kindOf(page({ name: "Something else" })), "blog")
    assert.equal(kindOf({ properties: {} }), "blog")
  })
})

describe("chartFence", () => {
  it("rebuilds the fence from a one-line chart code block", () => {
    assert.equal(chartFence("chart waste-collection/world-map"), "```chart waste-collection/world-map\n```")
    assert.equal(chartFence("  chart waste-collection/schedule-strip \n"), "```chart waste-collection/schedule-strip\n```")
  })

  it("leaves real code alone", () => {
    assert.equal(chartFence("chart"), null)
    assert.equal(chartFence("const chart = 1"), null)
    assert.equal(chartFence("chart a/b\nmore"), null)
    assert.equal(chartFence("chart ../etc/passwd"), null)
  })
})

describe("restoreFootnotes", () => {
  it("restores a marker and a definition", () => {
    assert.equal(
      restoreFootnotes("Rates fell.\\[^1\\]\n\n\\[^1\\]: World Bank, 2026."),
      "Rates fell.[^1]\n\n[^1]: World Bank, 2026.",
    )
  })

  it("leaves other escaped brackets alone", () => {
    assert.equal(restoreFootnotes("a \\[note\\] and \\[^ spaced\\]"), "a \\[note\\] and \\[^ spaced\\]")
  })
})
