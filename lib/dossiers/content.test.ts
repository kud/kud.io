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
      const figures = html.match(/<figure data-(chart|illustration)=/g)?.length ?? 0
      assert.equal(figures, dossierFigures(body))
      assert.doesNotMatch(html, /<code class="language-(chart|illustration)"/)
    })

    it("holds the shared illustration defs at most once", async () => {
      const html = await render()
      assert.ok((html.match(/<svg data-defs/g)?.length ?? 0) <= 1)
    })
  })
}

describe("the waste-collection page", () => {
  const body = readFileSync(join(DIR, "waste-collection.md"), "utf8")
  const fences = [...body.matchAll(/^```(chart|illustration) (\S+)$/gm)].map((m) => `${m[1]} ${m[2]}`)

  it("places the seven illustrations and the two matrices, in the order of the page", () => {
    assert.deepEqual(fences, [
      "illustration waste-collection/kerb-diptych",
      "illustration waste-collection/sack-to-hopper",
      "illustration waste-collection/bin-lifter-rear",
      "illustration waste-collection/side-loader-arm",
      "illustration waste-collection/crane-underground",
      "illustration waste-collection/pneumatic",
      "illustration waste-collection/small-vehicles-water",
      "chart waste-collection/left-behind",
      "chart waste-collection/lift-interface",
    ])
  })

  it("does not place the map, the schedules, the residual frequency or the fleet matrix", () => {
    for (const id of ["world-map", "schedule-strip", "residual-frequency", "fleet-matrix"])
      assert.doesNotMatch(body, new RegExp(`chart waste-collection/${id}`))
  })

  it("has the ten sections of the page before the footnotes, with one figure at most in each", () => {
    const sections = body.split(/^# /m).slice(1)
    assert.equal(sections.length, 10)
    for (const section of sections) assert.ok(dossierFigures(section) <= 1, section.split("\n")[0])
    assert.deepEqual(
      sections.map((section) => section.split("\n")[0]),
      [
        "The kerb in London and Paris",
        "By hand into the hopper",
        "A bin on the lifter",
        "The side arm",
        "The crane and the buried container",
        "Through a pipe",
        "Small vehicles and water",
        "How the bin is left",
        "The verdict",
        "Method and gaps",
      ],
    )
  })
})
