import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"
import remarkParse from "remark-parse"
import remarkRehype from "remark-rehype"
import { toHtml } from "hast-util-to-html"
import { unified } from "unified"
import { dossierFigures } from "./reading-time.ts"
import { rehypeChart } from "./rehype-chart.ts"

// Every dossier on disk is drawn through the same fence plugin the page uses, so
// a fence naming a chart, an illustration or a dossier that does not exist fails
// `npm test` here and not only the build.
const DIR = "content/dossiers"

for (const file of readdirSync(DIR).filter((name) => name.endsWith(".md"))) {
  describe(`dossier content ${file}`, () => {
    const body = readFileSync(join(DIR, file), "utf8")
    const render = async () => {
      const processor = unified().use(remarkParse).use(remarkRehype).use(rehypeChart)
      return toHtml(await processor.run(processor.parse(body)))
    }

    it("draws every figure fence it holds", async () => {
      const html = await render()
      const figures = html.match(/<figure class="ill"|<figure data-chart=/g)?.length ?? 0
      assert.equal(figures, dossierFigures(body))
      assert.doesNotMatch(html, /<code class="language-(chart|illustration)"/)
    })
  })
}

describe("the waste-collection page", () => {
  const body = readFileSync(join(DIR, "waste-collection.md"), "utf8")
  const fences = [...body.matchAll(/^```(chart|illustration) (\S+)$/gm)].map((m) => `${m[1]} ${m[2]}`)

  it("places the eight illustrations, in the order of the page, and no matrix", () => {
    assert.deepEqual(fences, [
      "illustration waste-collection/trade-street",
      "illustration waste-collection/sack-to-hopper",
      "illustration waste-collection/bin-lifter-rear",
      "illustration waste-collection/crane-underground",
      "illustration waste-collection/side-loader-arm",
      "illustration waste-collection/pneumatic",
      "illustration waste-collection/small-vehicles-water",
      "illustration waste-collection/one-street",
    ])
  })

  it("does not place the map, the schedules, the residual frequency or the fleet matrix", () => {
    for (const id of ["world-map", "schedule-strip", "residual-frequency", "fleet-matrix"])
      assert.doesNotMatch(body, new RegExp(`chart waste-collection/${id}`))
  })

  it("has the twelve sections of the page before the footnotes, with one figure at most in each and none in 03 and 04", () => {
    const sections = body.split(/^# /m).slice(1)
    assert.equal(sections.length, 12)
    for (const section of sections) assert.ok(dossierFigures(section) <= 1, section.split("\n")[0])
    assert.deepEqual(
      sections.map((section) => section.split("\n")[0]),
      [
        "An inner-London street at dawn",
        "By hand into the hopper",
        "Many carriers: one street, one collector",
        "Noise at dawn, ranked by evidence",
        "The indoor fetch",
        "The crane over a hole in the ground",
        "The crew alone",
        "The truck leaves the street",
        "Small vehicles, and a boat",
        "Same street, every system",
        "What could change",
        "Method and what isn't published",
      ],
    )
    assert.deepEqual(
      [2, 3].map((i) => dossierFigures(sections[i])),
      [0, 0],
    )
  })
})
