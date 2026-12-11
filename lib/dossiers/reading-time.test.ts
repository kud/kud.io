import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { dossierFigures, dossierReadingMinutes } from "./reading-time.ts"

const words = (n: number) => Array.from({ length: n }, () => "word").join(" ")
const fence = "```chart waste-collection/world-map\n```"

describe("dossier reading time", () => {
  it("counts the chart figures, not just the words", () => {
    const prose = words(440)
    assert.equal(dossierReadingMinutes(prose), 2)
    // Five figures at 45 seconds is nearly four minutes more.
    assert.equal(dossierReadingMinutes([prose, ...Array(5).fill(fence)].join("\n\n")), 6)
  })

  it("does not read a fence's own text as prose", () => {
    assert.equal(dossierFigures([fence, "text", fence].join("\n\n")), 2)
    assert.equal(dossierReadingMinutes(words(10) + "\n\n" + fence), 1)
  })

  it("is never below a minute, and rounds up", () => {
    assert.equal(dossierReadingMinutes(""), 1)
    assert.equal(dossierReadingMinutes(words(221)), 2)
  })

  it("leaves an ordinary code fence alone", () => {
    assert.equal(dossierFigures("```js\nconst a = 1\n```"), 0)
  })
})
