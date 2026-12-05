import { describe, it } from "node:test"
import assert from "node:assert/strict"
import remarkParse from "remark-parse"
import remarkRehype from "remark-rehype"
import { toHtml } from "hast-util-to-html"
import { unified } from "unified"
import { ILLUSTRATIONS, buildIllustration } from "./illustrations/index.ts"
import { defsSvg, illustrationHtml } from "./illustrations/figure.ts"
import { ACTIVE, STRUCTURE, SCHEMATIC, W, label, placeholder } from "./illustrations/parts.ts"
import { dossierFigures, dossierReadingMinutes } from "./reading-time.ts"
import { rehypeChart } from "./rehype-chart.ts"
import type { Illustration } from "./illustrations/types.ts"

const IDS = [
  "kerb-diptych",
  "sack-to-hopper",
  "bin-lifter-rear",
  "side-loader-arm",
  "crane-underground",
  "pneumatic",
  "small-vehicles-water",
].map((id) => `waste-collection/${id}`)

const render = async (markdown: string) => {
  const processor = unified().use(remarkParse).use(remarkRehype).use(rehypeChart)
  return toHtml(await processor.run(processor.parse(markdown)))
}

const fence = (id: string) => `\`\`\`illustration ${id}\n\`\`\``

describe("the illustration registry", () => {
  it("holds the seven figures of the page, each with a headline and frames", () => {
    assert.deepEqual(Object.keys(ILLUSTRATIONS).sort(), [...IDS].sort())
    for (const id of IDS) {
      const { headline, frames, viewBox } = ILLUSTRATIONS[id]
      assert.ok(headline.length > 20, id)
      assert.ok(frames.length >= 1, id)
      assert.ok(viewBox.h > 0, id)
      for (const frame of frames) assert.ok(frame.caption && frame.body, id)
    }
  })

  it("gives the four-step mechanisms four frames and the panoramas one", () => {
    for (const id of ["sack-to-hopper", "bin-lifter-rear", "side-loader-arm", "crane-underground"])
      assert.equal(ILLUSTRATIONS[`waste-collection/${id}`].frames.length, 4, id)
    for (const id of ["kerb-diptych", "pneumatic", "small-vehicles-water"]) {
      const ill = ILLUSTRATIONS[`waste-collection/${id}`]
      assert.equal(ill.layout, "single", id)
      assert.equal(ill.frames.length, 1, id)
      assert.ok((ill.viewBox.w ?? W) > W, id)
    }
  })

  it("states no geometry and no figure while a drawing is to come", () => {
    for (const id of IDS)
      for (const frame of ILLUSTRATIONS[id].frames) {
        assert.match(frame.body, /schematic: drawing to come/, id)
        assert.doesNotMatch(frame.body, /\d+\s?(mm|cm|m|km\/h|kg|L)\b/, id)
      }
  })

  it("fails the build on an unknown illustration or a malformed id", async () => {
    await assert.rejects(buildIllustration("waste-collection/nope"), /is unknown/)
    await assert.rejects(buildIllustration("one-part"), /must read/)
  })
})

describe("an illustration's source ids", () => {
  const drawn = (source: string): Illustration => ({
    headline: "A drawn figure that states its claim.",
    viewBox: { y0: 0, h: 100 },
    frames: [{ caption: "Step", note: "A note.", body: label(10, 10, "x") }],
    source,
  })

  it("links each id it names to the page it traces to", async () => {
    ILLUSTRATIONS["waste-collection/test-drawn"] = drawn("LON-09, PAR-03. Not to scale.")
    try {
      const built = await buildIllustration("waste-collection/test-drawn")
      assert.deepEqual(built.sources.map((s) => s.id), ["LON-09", "PAR-03"])
      const html = illustrationHtml(built, { defs: false })
      assert.match(html, /<summary>2 published sources<\/summary>/)
      assert.match(html, /<a href="https:\/\/[^"]+">[^<]+<\/a> \(LON-09\)/)
    } finally {
      delete ILLUSTRATIONS["waste-collection/test-drawn"]
    }
  })

  it("fails the build on an id that is not a page in sources.yml", async () => {
    ILLUSTRATIONS["waste-collection/test-ghost"] = drawn("ZZZ-99. Not to scale.")
    try {
      await assert.rejects(buildIllustration("waste-collection/test-ghost"), /cites ZZZ-99, which is not in sources\.yml/)
    } finally {
      delete ILLUSTRATIONS["waste-collection/test-ghost"]
    }
  })
})

describe("the illustration markup", () => {
  it("is one figure: a headline, numbered frames with a caption each, a legend and a source line", async () => {
    const html = await render(fence("waste-collection/sack-to-hopper"))
    assert.match(html, /<figure data-illustration="waste-collection\/sack-to-hopper" data-width="full" data-layout="sequence"/)
    assert.match(html, /<p data-role="headline"[^>]*>By hand:/)
    assert.equal(html.match(/<li><div data-role="step">/g)?.length, 4)
    assert.match(html, /<div data-role="step"><span>1<\/span> Out at the kerb<\/div>/)
    assert.match(html, /<div data-role="step"><span>4<\/span> Nothing left behind<\/div>/)
    assert.match(html, /<figcaption data-role="source"><span>Drawing to come\. Not to scale\.<\/span>/)
  })

  it("names every frame to a screen reader, in order", async () => {
    const html = await render(fence("waste-collection/crane-underground"))
    assert.match(html, /role="img" aria-label="1\. Hook the head"/)
    assert.match(html, /aria-label="4\. Back into the pit"/)
  })

  it("is inline <svg> in the page's own tokens: no <img>, no literal colour", async () => {
    const html = (await Promise.all(IDS.map((id) => render(fence(id))))).join("")
    assert.doesNotMatch(html, /<img/)
    assert.doesNotMatch(html, /(fill|stroke)="#[0-9a-f]{3,8}"/i)
    assert.doesNotMatch(html, /rgba?\(|hsla?\(/i)
    assert.match(html, /stroke="var\(--hatch\)"/)
  })

  it("keeps the same three legend rows under every figure, in words as well as marks", async () => {
    for (const id of IDS) {
      const html = await render(fence(id))
      assert.match(html, /<li><svg[^>]*aria-hidden="true"[^>]*>.*?<\/svg>What moves in this step<\/li>/, id)
      assert.match(html, /Direction of motion<\/li>/, id)
      assert.match(html, /Schematic: geometry not published<\/li>/, id)
    }
  })

  it("draws a panorama as one frame, spanning the width, with no step number", async () => {
    const html = await render(fence("waste-collection/pneumatic"))
    assert.match(html, /data-layout="single"/)
    assert.match(html, /viewBox="0 0 1040 220"/)
    assert.doesNotMatch(html, /<div data-role="step"><span>/)
    assert.match(html, /aria-label="A pneumatic system, in section"/)
  })

  it("puts the shared defs in the page once, before the first figure, and never twice", async () => {
    const html = await render([fence(IDS[1]), "Between.", fence(IDS[2]), fence(IDS[3])].join("\n\n"))
    assert.equal(html.match(/<svg data-defs/g)?.length, 1)
    assert.equal(html.match(/id="hatch"/g)?.length, 1)
    assert.equal(html.match(/id="arrow"/g)?.length, 1)
    assert.ok(html.indexOf("<svg data-defs") < html.indexOf("<figure data-illustration"))
    assert.match(defsSvg, /width="0" height="0" aria-hidden="true"/)
    assert.doesNotMatch(defsSvg, /display:\s*none/)
  })

  it("leaves a page's charts and ordinary code alone", async () => {
    const html = await render(`${fence(IDS[1])}\n\n\`\`\`chart waste-collection/left-behind\n\`\`\`\n\n\`\`\`js\nconst a = 1\n\`\`\``)
    assert.match(html, /<figure data-chart="waste-collection\/left-behind"/)
    assert.match(html, /<pre><code class="language-js">/)
    assert.equal(html.match(/<svg data-defs/g)?.length, 1)
  })
})

describe("the shared parts", () => {
  it("draw structure thin and grey, the moving part heavy, the unpublished part hatched", () => {
    assert.match(STRUCTURE, /stroke="var\(--fg-3\)" stroke-width="1\.25"/)
    assert.match(ACTIVE, /stroke="var\(--fg\)" stroke-width="2\.25" fill="var\(--seq-2\)"/)
    assert.match(SCHEMATIC, /stroke-dasharray="3 2" fill="url\(#hatch\)"/)
  })

  it("escape a label", () => {
    assert.equal(label(1, 2, "a < b"), '<text x="1" y="2" text-anchor="start">a &lt; b</text>')
  })

  it("draw the placeholder inside the frame, with a label on the ground", () => {
    const body = placeholder(260, 200, 0)
    assert.match(body, /<rect x="2" y="2" width="256" height="196"/)
    assert.match(body, /schematic: drawing to come/)
  })
})

describe("reading time with illustrations", () => {
  it("counts an illustration fence as a figure and does not read it as prose", () => {
    const text = ["Some words here.", fence(IDS[1]), "More words.", "```chart waste-collection/left-behind\n```"].join("\n\n")
    assert.equal(dossierFigures(text), 2)
    assert.equal(dossierReadingMinutes(text), 2)
  })
})
