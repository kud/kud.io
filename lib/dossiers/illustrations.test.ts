import { describe, it } from "node:test"
import assert from "node:assert/strict"
import remarkParse from "remark-parse"
import remarkRehype from "remark-rehype"
import { toHtml } from "hast-util-to-html"
import { unified } from "unified"
import { buildIllustration, type BuiltIllustration, type Manifest } from "./illustrations/index.ts"
import { compactIds, illustrationHtml, noiseSvg } from "./illustrations/figure.ts"
import { GUTTER, STAGE, calloutSvg, layout, type Callout } from "./illustrations/callouts.ts"
import { dossierFigures, dossierReadingMinutes } from "./reading-time.ts"
import { rehypeChart } from "./rehype-chart.ts"

// SYNTHETIC: a manifest as scripts/render-illustrations.mjs writes it, so the markup is tested without a render.
const callout = (over: Partial<Callout> = {}): Callout => ({ key: "k", n: 1, label: "Hopper", qualifier: "", dx: 40, dy: -30, at: [100, 200], ...over })
const manifest = (over: Partial<Manifest> = {}): Manifest => ({
  id: "waste-collection/test",
  duration: 8,
  fps: 30,
  clip: {
    width: 716,
    height: 956,
    variants: [
      { file: "clip.webm", type: 'video/webm; codecs="vp09.00.31.08"', bytes: 1 },
      { file: "clip.mp4", type: 'video/mp4; codecs="avc1.64001f"', bytes: 1 },
    ],
  },
  posters: { 716: "poster-716.webp", 1432: "poster-1432.webp" },
  stills: [1, 2, 3, 4].map((n) => ({ n, t: n, files: { 716: `still-${n}-716.webp`, 1432: `still-${n}-1432.webp` } })),
  steps: [[0, 2], [2, 4], [4, 6], [6, 8]],
  stage: [358, 478],
  meta: {
    title: "Underground container",
    place: "Amsterdam",
    key: [{ label: "Moving: the bin assembly", mark: "accent" }, { label: "Schematic", mark: "schematic" }],
    timing: "Compressed from ≈ 5 min",
    sources: ["AMS-03", "AMS-04", "STD-33"],
  },
  captions: [1, 2, 3, 4].map((n) => ({ n, title: `Step ${n} <b>`, body: `Body ${n}.` })),
  callouts: [1, 2, 3, 4].map((n) => ({ n, from: n === 3 ? 4.5 : null, until: n === 4 ? 7.5 : null, items: n === 4 ? [] : [callout({ n: 1, label: `Label ${n}`, qualifier: "schematic" })] })),
  backdrop: "#e2e3e6",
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
  const html = illustrationHtml(built(), 4)

  it("is one figure: an eyebrow, a stage of four stills, a key, a footer, and the text equivalent", () => {
    assert.match(html, /<figure class="ill" data-ill="waste-collection\/test"/)
    assert.match(html, /<header class="ill-eyebrow"[^>]*><span>Fig\. 4 · Underground container<\/span><span>Amsterdam<\/span><\/header>/)
    assert.equal(html.match(/<li data-step="\d"><img /g)?.length, 4)
    assert.equal(html.match(/<ol class="ill-steps">/g)?.length, 1)
    assert.match(html, /<p class="ill-key">/)
  })

  it("serves each still at two widths, natively, and leaves its words to the caption beside it", () => {
    assert.match(html, /srcset="\/dossiers\/waste-collection\/illustrations\/test\/still-1-716\.webp 716w, \/dossiers\/waste-collection\/illustrations\/test\/still-1-1432\.webp 1432w"/)
    const images = html.match(/<img [^>]*>/g) ?? []
    assert.equal(images.length, 5)
    for (const img of images) {
      assert.match(img, / alt="">$/)
      assert.match(img, /width="716" height="956" loading="lazy" decoding="async"/)
      assert.match(img, / sizes="[^"]+"/)
    }
    assert.match(html, /<div class="ill-cap" aria-hidden="true"><span class="ill-n">1<\/span><div><h3>Step 1 &lt;b&gt;<\/h3><p>Body 1\.<\/p>/)
  })

  it("puts the clip's first frame on the stage as a poster image, under where the clip will be", () => {
    assert.match(html, /<div class="ill-stage"><img class="ill-poster" data-poster src="[^"]*\/poster-716\.webp" srcset="[^"]*\/poster-716\.webp 716w, [^"]*\/poster-1432\.webp 1432w"/)
  })

  it("puts the callouts in an SVG over each still, aria-hidden, never in the image", () => {
    assert.equal(html.match(/<svg class="ill-callouts" viewBox="0 0 358 478" aria-hidden="true"/g)?.length, 4)
    assert.match(html, /<text class="lab"[^>]*>Label 1<\/text>/)
  })

  it("gives the script what it needs and no more: the clip's sources in order, the steps, the label windows", () => {
    const data = JSON.parse(/data-clip="([^"]*)"/.exec(html)![1].replaceAll("&quot;", '"').replaceAll("&amp;", "&"))
    assert.deepEqual(data, {
      d: 8,
      steps: [[0, 2], [2, 4], [4, 6], [6, 8]],
      stills: [1, 2, 3, 4],
      from: [null, null, 4.5, null],
      until: [null, null, null, 7.5],
      clips: [
        ["/dossiers/waste-collection/illustrations/test/clip.webm", 'video/webm; codecs="vp09.00.31.08"'],
        ["/dossiers/waste-collection/illustrations/test/clip.mp4", 'video/mp4; codecs="avc1.64001f"'],
      ],
      size: [716, 956],
    })
    assert.doesNotMatch(html, /<video|<source|<script|autoplay|\bloop\b|poster=|rel="preload"/)
  })

  it("offers Play and Replay, which the stylesheet shows only where scripts run", () => {
    assert.match(html, /<button type="button" data-act="play">Play<\/button><button type="button" data-act="replay">Replay<\/button>/)
  })

  it("names the panels of a figure that has labels, on every still, in per cent of the stage", () => {
    assert.doesNotMatch(html, /ill-labels/)
    const out = illustrationHtml(built(manifest({ labels: [{ key: "a", text: "Side <loader>", at: [179, 47.8] }, { key: "b", text: "Gone", at: null }] })), 8)
    assert.equal(out.match(/<div class="ill-labels" aria-hidden="true"><span style="left:50\.00%;top:10\.00%">Side &lt;loader&gt;<\/span><\/div>/g)?.length, 4)
    assert.doesNotMatch(out, /Gone/)
  })

  it("says the timing and the source ids in the footer, and links the pages", () => {
    assert.match(html, /<span class="ill-src">Compressed from ≈ 5 min<br>AMS-03 · 04 · STD-33<\/span>/)
    assert.match(html, /<summary>1 published source<\/summary>/)
  })

  it("escapes what it is given", () => {
    assert.doesNotMatch(html, /Step 1 <b>/)
  })

  it("numbers the figure from its place in the page, never from the manifest", () => {
    assert.match(illustrationHtml(built(), 7), /Fig\. 7 · Underground container/)
  })

  it("draws the noise strip only for a figure that has one: measured bars solid, the rest hatched and labelled", () => {
    assert.doesNotMatch(html, /ill-noise/)
    const m = manifest()
    m.meta.noise = [
      { phase: "arrive", from: 0, to: 1 },
      { phase: "idle", from: 1, to: 3 },
      { phase: "lift-tip", from: 3, to: 4 },
      { phase: "leave", from: 4, to: 8 },
    ]
    const out = illustrationHtml(built(m), 1)
    assert.match(out, /<svg class="ill-noise" viewBox="0 0 358 84"[^>]*role="img"/)
    assert.match(out, /<title>Noise during the stop, diesel lorry<\/title><desc>arrive: not measured; idle: 63–64 dB\(A\); lift-tip: 73–75 dB\(A\); leave: not measured<\/desc>/)
    assert.equal(out.match(/class="ill-hatch"/g)?.length, 2)
    assert.match(out, />IDLE<\/text>/)
    assert.match(out, />63–64<\/text>/)
    assert.match(out, />LIFT · TIP<\/text>/)
    assert.match(out, /ELECTRIC OR ePTO · NOT MEASURED/)
    assert.match(out, /1 dB = |Bars start at 50 dB\(A\)/)
    assert.match(out, /\(N9, N10\)/)
  })

  it("keeps the four two-line labels 6 px apart and inside the strip, never shrunk", () => {
    const segs = [
      { phase: "arrive", from: 0, to: 1 }, { phase: "wheel-wait", from: 1, to: 2.2 }, { phase: "lift-tip", from: 2.2, to: 3 },
      { phase: "compact", from: 3, to: 3.4 }, { phase: "wheel-wait", from: 3.4, to: 8.6 }, { phase: "lift-tip", from: 8.6, to: 9.4 },
      { phase: "compact", from: 9.4, to: 9.8 }, { phase: "wheel-wait", from: 9.8, to: 12 }, { phase: "idle", from: 12, to: 14.6 }, { phase: "leave", from: 14.6, to: 16 },
    ] as const
    const svg = noiseSvg([...segs], 16)
    const first = [...svg.matchAll(/class="ill-nlab" x="([\d.]+)" y="53" text-anchor="middle">([^<]+)</g)].map((m) => ({ cx: +m[1], text: m[2] }))
    assert.deepEqual(first.map((b) => b.text).sort(), ["COMPACT", "IDLE", "LIFT · TIP", "WHEEL · WAIT"])
    const sorted = first.map((b) => ({ ...b, half: (Math.max(b.text.length, 5) * 6.7) / 2 })).sort((a, b) => a.cx - b.cx)
    for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i].cx - sorted[i].half - (sorted[i - 1].cx + sorted[i - 1].half) >= 5.8, `${sorted[i - 1].text} / ${sorted[i].text}`)
    assert.ok(sorted[0].cx - sorted[0].half >= 0 && sorted[3].cx + sorted[3].half <= 358)
  })

  it("puts the 50 dB(A) floor at the plot's foot and 80 at its top (1 dB = 4/3 px)", () => {
    const svg = noiseSvg([{ phase: "idle", from: 0, to: 8 }], 8)
    // 63 dB: 13 above the floor, 17.33 px; the range 63 to 64 is 1.33 px
    assert.match(svg, /class="ill-bar" x="0\.00" y="22\.67" width="358\.00" height="17\.33"/)
    assert.match(svg, /class="ill-range"[^>]*y="21\.33"[^>]*height="1\.33"/)
  })

  it("lists no sources for a figure that cites none", () => {
    const m = manifest({ sources: [] }); m.meta.sources = []
    const out = illustrationHtml({ ...built(m), sources: [] }, 1)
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
