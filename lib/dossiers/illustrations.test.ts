import { describe, it } from "node:test"
import assert from "node:assert/strict"
import remarkParse from "remark-parse"
import remarkRehype from "remark-rehype"
import { toHtml } from "hast-util-to-html"
import { unified } from "unified"
import { buildIllustration, type BuiltIllustration, type Manifest } from "./illustrations/index.ts"
import { compactIds, illustrationHtml } from "./illustrations/figure.ts"
import { GUTTER, STAGE, calloutSvg, layout, type Callout } from "./illustrations/callouts.ts"
import { dossierFigures, dossierReadingMinutes } from "./reading-time.ts"
import { rehypeChart } from "./rehype-chart.ts"

// SYNTHETIC: a manifest as scripts/render-illustrations.mjs writes it, so the markup is tested without a render.
const callout = (over: Partial<Callout> = {}): Callout => ({ key: "k", n: 1, label: "Hopper", qualifier: "", dx: 40, dy: -30, at: [100, 200], ...over })
const manifest = (over: Partial<Manifest> = {}): Manifest => ({
  id: "waste-collection/test",
  duration: 8,
  fps: 30,
  clip: { mp4: "clip.mp4", webm: "clip.webm", width: 716, height: 956 },
  stills: [1, 2, 3, 4].map((n) => ({ n, t: n, src: [716, 1432] })),
  steps: [[0, 2], [2, 4], [4, 6], [6, 8]],
  stage: [358, 478],
  meta: {
    fig: 5,
    title: "Underground container",
    place: "Amsterdam",
    key: [{ label: "Moving: the bin assembly", mark: "accent" }, { label: "Schematic", mark: "schematic" }],
    timing: "Compressed from ≈ 5 min",
    sources: ["AMS-03", "AMS-04", "STD-33"],
  },
  captions: [1, 2, 3, 4].map((n) => ({ n, title: `Step ${n} <b>`, body: `Body ${n}.` })),
  callouts: [1, 2, 3, 4].map((n) => ({ n, from: null, items: n === 4 ? [] : [callout({ n: 1, label: `Label ${n}`, qualifier: "schematic" })] })),
  backdrop: "#e9ebed",
  sources: ["AMS-03", "AMS-04", "STD-33"],
  hash: "0".repeat(64),
  ...over,
})
const built = (m = manifest()): BuiltIllustration => ({
  id: "waste-collection/test",
  manifest: m,
  sources: [{ id: "AMS-03", name: "Pub, Page", url: "https://example.org/a" }],
  base: "/dossiers/waste-collection/illustrations/test",
})

describe("callouts", () => {
  it("hangs a pill on the left gutter when dx is negative and on the right otherwise", () => {
    const left = layout(callout({ dx: -30 }))!
    const right = layout(callout({ dx: 30 }))!
    assert.equal(left.bx, GUTTER)
    assert.equal(left.ex, left.bx + left.w)
    assert.equal(right.bx + right.w, STAGE.width - GUTTER)
    assert.equal(right.ex, right.bx)
  })

  it("keeps the pill 12 px inside the stage, top and bottom", () => {
    assert.equal(layout(callout({ at: [50, 5], dy: -40 }))!.ly, 22 / 2 + GUTTER)
    assert.equal(layout(callout({ at: [50, 470], dy: 40, qualifier: "x" }))!.ly, STAGE.height - 34 / 2 - GUTTER)
  })

  it("is taller with a qualifier, and draws a leader from the dot to the pill", () => {
    assert.equal(layout(callout({ qualifier: "" }))!.h, 22)
    assert.equal(layout(callout({ qualifier: "schematic" }))!.h, 34)
    const svg = calloutSvg(callout({ qualifier: "schematic" }))
    assert.match(svg, /<path class="lead" d="M100 200 L/)
    assert.match(svg, /<circle class="dot" cx="100" cy="200" r="2\.6"\/>/)
    assert.match(svg, /<text class="q"[^>]*>schematic<\/text>/)
  })

  it("draws nothing for an anchor the scene did not expose, and escapes its words", () => {
    assert.equal(calloutSvg(callout({ at: null })), "")
    assert.doesNotMatch(calloutSvg(callout({ label: "<i>" })), /<i>/)
  })
})

describe("the illustration markup", () => {
  const html = illustrationHtml(built())

  it("is one figure: an eyebrow, a stage of four stills, a key, a footer, and the text equivalent", () => {
    assert.match(html, /<figure class="ill" data-ill="waste-collection\/test"/)
    assert.match(html, /<header class="ill-eyebrow"[^>]*><span>Fig\. 5 · Underground container<\/span><span>Amsterdam<\/span><\/header>/)
    assert.equal(html.match(/<li data-step="\d"><img /g)?.length, 4)
    assert.equal(html.match(/<ol class="ill-steps">/g)?.length, 1)
    assert.match(html, /<p class="ill-key">/)
  })

  it("serves each still at two widths, natively, with the alt text the caption gives", () => {
    assert.match(html, /srcset="\/dossiers\/waste-collection\/illustrations\/test\/still-1-716\.webp 716w, \/dossiers\/waste-collection\/illustrations\/test\/still-1-1432\.webp 1432w"/)
    assert.match(html, /alt="1\. Step 1 &lt;b&gt;: Body 1\."/)
    assert.match(html, /width="716" height="956"/)
  })

  it("puts the callouts in an SVG over each still, aria-hidden, never in the image", () => {
    assert.equal(html.match(/<svg class="ill-callouts" viewBox="0 0 358 478" aria-hidden="true"/g)?.length, 4)
    assert.match(html, /<text class="lab"[^>]*>Label 1<\/text>/)
  })

  it("gives the script what it needs and no more: the clip files, the poster, the steps", () => {
    assert.match(html, /data-webm="\/dossiers\/waste-collection\/illustrations\/test\/clip\.webm"/)
    assert.match(html, /data-mp4="[^"]*clip\.mp4"/)
    assert.match(html, /data-poster="[^"]*still-1-716\.webp"/)
    assert.match(html, /data-steps="\[\[0,2\],\[2,4\],\[4,6\],\[6,8\]\]"/)
    assert.doesNotMatch(html, /<video|<script/)
  })

  it("keeps the player's buttons hidden until the script makes them real", () => {
    assert.match(html, /<button type="button" data-act="pause" hidden>Pause<\/button><button type="button" data-act="replay" hidden>Replay<\/button>/)
  })

  it("says the timing and the source ids in the footer, and links the pages", () => {
    assert.match(html, /<span class="ill-src">Compressed from ≈ 5 min<br>AMS-03 · 04 · STD-33<\/span>/)
    assert.match(html, /<summary>1 published source<\/summary>/)
  })

  it("escapes what it is given", () => {
    assert.doesNotMatch(html, /Step 1 <b>/)
  })

  it("draws a noise strip only for a figure that has one, every level 'not published'", () => {
    assert.doesNotMatch(html, /ill-noise/)
    const m = manifest()
    m.meta.noise = [{ label: "Arrive", from: 0, to: 1 }, { label: "Idle", from: 1, to: 3 }]
    const withNoise = illustrationHtml(built(m))
    assert.equal(withNoise.match(/dB\(A\): not published/g)?.length, 2)
    assert.match(withNoise, /<ol class="ill-noise" aria-label="Noise by phase, not published">/)
  })

  it("lists no sources for a figure that cites none", () => {
    const m = manifest({ sources: [] }); m.meta.sources = []
    const out = illustrationHtml({ ...built(m), sources: [] })
    assert.doesNotMatch(out, /<details/)
    assert.doesNotMatch(out, /<br>/)
  })
})

describe("source ids", () => {
  it("are grouped by prefix in the footer", () => {
    assert.equal(compactIds(["AMS-03", "AMS-04", "AMS-06", "STD-33"]), "AMS-03 · 04 · 06 · STD-33")
    assert.equal(compactIds(["SAO-15", "NYC-13", "NYC-07"]), "SAO-15 · NYC-13 · 07")
    assert.equal(compactIds([]), "")
  })
})

describe("an illustration fence", () => {
  const render = async (markdown: string) => {
    const processor = unified().use(remarkParse).use(remarkRehype).use(rehypeChart)
    return toHtml(await processor.run(processor.parse(markdown)))
  }

  it("fails the build with no render, or a malformed id, or an unsafe one", async () => {
    await assert.rejects(buildIllustration("waste-collection/nope"), /has no render in .*npm run render:illustrations -- --only nope/)
    await assert.rejects(buildIllustration("one-part"), /must read/)
    await assert.rejects(render("```illustration waste-collection/nope\n```"), /has no render/)
  })

  it("leaves a page's charts and ordinary code alone", async () => {
    const html = await render("```chart waste-collection/left-behind\n```\n\n```js\nconst a = 1\n```")
    assert.match(html, /<figure data-chart="waste-collection\/left-behind"/)
    assert.match(html, /<pre><code class="language-js">/)
  })
})

describe("reading time with illustrations", () => {
  const fence = "```illustration waste-collection/crane-underground\n```"
  it("counts an illustration fence as a figure and does not read it as prose", () => {
    const text = ["Some words here.", fence, "More words.", "```chart waste-collection/left-behind\n```"].join("\n\n")
    assert.equal(dossierFigures(text), 2)
    assert.equal(dossierReadingMinutes(text), 2)
  })
})
