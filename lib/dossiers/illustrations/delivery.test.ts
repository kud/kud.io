import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { existsSync, readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"
import { gzipSync } from "node:zlib"
import { build } from "esbuild"
import remarkParse from "remark-parse"
import remarkRehype from "remark-rehype"
import { toHtml } from "hast-util-to-html"
import { unified } from "unified"
import { rehypeChart } from "../rehype-chart.ts"
import { BUDGETS, clipBudget, codecOf } from "./budgets.ts"
import { clipProblems, figureProblems, filesOf, mp4Problems, pageClipBytes } from "./delivery.ts"
import type { Manifest } from "./index.ts"
import { readMp4 } from "./mp4.ts"
import { PENDING } from "./pending.ts"
import { outputDir } from "./render-config.ts"

// What a reader's browser is sent for the figures, checked on the committed files: nothing here renders or
// encodes. The budgets are in budgets.ts, the checks in delivery.ts (the build runs the same ones).
const ROOT = process.cwd()
const DOSSIER = "waste-collection"
const SCENES = join(ROOT, "illustrations", DOSSIER)
const ids = readdirSync(SCENES).filter((name) => existsSync(join(SCENES, name, "scene.ts"))).sort()
const dirOf = (id: string) => join(ROOT, outputDir(DOSSIER, id))
const manifests = new Map<string, Manifest>(ids.map((id) => [id, JSON.parse(readFileSync(join(dirOf(id), "manifest.json"), "utf8"))]))
// Figures still carrying their previous render (pending.ts) are not held to the delivery rules yet.
const delivered = ids.filter((id) => !PENDING.render.includes(id))

describe("the delivery of the figures", () => {
  for (const id of PENDING.render) it(`${id}: pending re-render through the pipeline`, { skip: true }, () => {})

  for (const id of delivered) {
    describe(id, () => {
      const manifest = manifests.get(id)!
      const dir = dirOf(id)

      it("has every file its manifest names, each named by its content, within budget, and nothing else", () => {
        assert.deepEqual(figureProblems(dir, manifest), [])
      })

      it("ships an H.264 MP4 last, and a VP9 WebM before it only where it is a fifth smaller", () => {
        const kinds = manifest.clip.variants.map((v) => codecOf(v.type))
        assert.ok(kinds.length === 1 ? kinds[0] === "h264" : kinds.join() === "vp9,h264", kinds.join())
        const [first, last] = [manifest.clip.variants[0], manifest.clip.variants.at(-1)!]
        if (kinds.length === 2) assert.ok(first.bytes <= last.bytes * (1 - BUDGETS.vp9Saving), `${first.bytes} against ${last.bytes}`)
        assert.match(last.type, /^video\/mp4; codecs="avc1\.[0-9a-f]{6}"$/)
        if (kinds.length === 2) assert.match(first.type, /^video\/webm; codecs="vp09\.\d\d\.\d\d\.\d\d"$/)
      })

      it("records how each clip was encoded, and meets the quality floor", () => {
        const encode = manifest.encode as { floor: typeof BUDGETS.floor; h264: { crf: number; bytes: number; args: string[]; ssim: { mean: number; min: number } }; vp9: null | { shipped: boolean; ssim: { mean: number; min: number } } }
        assert.deepEqual(encode.floor, BUDGETS.floor)
        assert.ok(encode.h264.crf > 0 && encode.h264.args.includes("libx264"))
        assert.equal(encode.h264.bytes, manifest.clip.variants.at(-1)!.bytes)
        for (const clip of [encode.h264, ...(encode.vp9?.shipped ? [encode.vp9] : [])]) {
          assert.ok(clip.ssim.mean >= BUDGETS.floor.mean, `mean ${clip.ssim.mean}`)
          assert.ok(clip.ssim.min >= BUDGETS.floor.min, `worst frame ${clip.ssim.min}`)
        }
      })

      it("has a poster and four stills at both sizes", () => {
        assert.deepEqual(Object.keys(manifest.posters), ["716", "1432"])
        assert.equal(filesOf(manifest).filter(([, kind]) => kind === "image").length, 10)
      })
    })
  }

  it("keeps the clips of the whole page within the page budget, on either rung", () => {
    const total = pageClipBytes(delivered.map((id) => manifests.get(id)!))
    assert.ok(total.h264 <= BUDGETS.page.h264, `H.264 rung: ${total.h264} B`)
    assert.ok(total.vp9 <= BUDGETS.page.vp9 || total.vp9 === total.h264, `VP9 rung: ${total.vp9} B`)
  })
})

describe("the checks can fail", () => {
  // SYNTHETIC: a clip one byte over each budget, and one well inside.
  it("refuses a clip over its budget, by codec and by duration", () => {
    assert.equal(clipBudget("h264", 9), 270_000)
    assert.equal(clipBudget("h264", 30), 500_000)
    assert.equal(clipBudget("vp9", 9), 198_000)
    assert.equal(clipBudget("vp9", 30), 380_000)
    assert.deepEqual(clipProblems("clip.mp4", 'video/mp4; codecs="avc1.64001f"', 270_000, 9), [])
    assert.match(clipProblems("clip.mp4", 'video/mp4; codecs="avc1.64001f"', 270_001, 9)[0], /over the h264 budget of 270000 B/)
    assert.match(clipProblems("clip.webm", 'video/webm; codecs="vp09.00.31.08"', 198_001, 9)[0], /over the vp9 budget of 198000 B/)
  })

  // SYNTHETIC: a real committed MP4 with its mdat moved before its moov, as an encoder without faststart leaves it.
  const id = delivered[0], manifest = manifests.get(id)!
  const variant = manifest.clip.variants.at(-1)!
  const good = readFileSync(join(dirOf(id), variant.file))
  const want = { width: 716, height: 956, duration: manifest.duration, fps: manifest.fps, type: variant.type }
  const reorder = (b: Buffer) => {
    const parts: { type: string; bytes: Buffer }[] = []
    for (let i = 0; i < b.length; ) { const size = b.readUInt32BE(i); parts.push({ type: b.toString("latin1", i + 4, i + 8), bytes: b.subarray(i, i + size) }); i += size }
    const moov = parts.findIndex((p) => p.type === "moov"), mdat = parts.findIndex((p) => p.type === "mdat")
    ;[parts[moov], parts[mdat]] = [parts[mdat], parts[moov]]
    return Buffer.concat(parts.map((p) => p.bytes))
  }

  it("reads a committed MP4 as fit: moov first, one avc1 track, 716 x 956, BT.709", () => {
    const mp4 = readMp4(good)
    assert.ok(mp4.order.indexOf("moov") < mp4.order.indexOf("mdat"))
    assert.deepEqual(mp4.video?.colour, { primaries: 1, transfer: 1, matrix: 1, full: false })
    assert.deepEqual(mp4Problems(variant.file, mp4, want), [])
  })

  it("refuses an MP4 whose mdat comes first", () => {
    const problems = mp4Problems("mdat-first.mp4", readMp4(reorder(good)), want)
    assert.equal(problems.length, 1)
    assert.match(problems[0], /moov must come before mdat/)
  })

  it("refuses an MP4 of another size, length or codec string", () => {
    const mp4 = readMp4(good)
    assert.match(mp4Problems("x.mp4", mp4, { ...want, width: 720 })[0], /tkhd is 716 x 956, not 720 x 956/)
    assert.match(mp4Problems("x.mp4", mp4, { ...want, duration: want.duration + 0.5 })[0], /to within a frame/)
    assert.match(mp4Problems("x.mp4", mp4, { ...want, type: 'video/mp4; codecs="avc1.640028"' })[0], /its avcC record says/)
  })

  it("refuses a figure with a missing file, a file not named by its content, or a stray one", () => {
    const m: Manifest = structuredClone(manifest)
    m.posters["716"] = "poster-716-00000000.webp"
    m.stills[0].files["716"] = Object.values(manifest.stills[1].files)[0]
    const problems = figureProblems(dirOf(id), m)
    assert.ok(problems.some((p) => /poster-716-00000000\.webp is missing/.test(p)))
    assert.ok(problems.some((p) => /is in the figure's directory and in no manifest/.test(p)))
  })
})

describe("the page's markup for the figures", async () => {
  const body = readFileSync(join(ROOT, "content/dossiers", `${DOSSIER}.md`), "utf8")
  const processor = unified().use(remarkParse).use(remarkRehype).use(rehypeChart)
  const html = toHtml(await processor.run(processor.parse(body)))
  const figures = html.split('<figure class="ill"').slice(1).map((part) => part.slice(0, part.indexOf("</figure>")))
  const unescape = (text: string) => text.replaceAll("&#x22;", '"').replaceAll("&quot;", '"').replaceAll("&#x26;", "&").replaceAll("&amp;", "&")

  it("holds the eight figures, with no video, source, autoplay, loop, poster attribute or preload in the server's HTML", () => {
    assert.equal(figures.length, 8)
    for (const figure of figures) assert.doesNotMatch(figure, /<video|<source|autoplay|\bloop\b| poster=|rel="preload"|manifest\.json/)
  })

  it("gives every image its size, lazy loading, async decoding, sizes and an empty alt", () => {
    for (const figure of figures) {
      const images = figure.match(/<img [^>]*>/g) ?? []
      assert.equal(images.length, 5)
      for (const img of images) {
        assert.match(img, /width="716" height="956"/)
        assert.match(img, /loading="lazy"/)
        assert.match(img, /decoding="async"/)
        assert.match(img, / sizes="[^"]+"/)
        assert.match(img, / alt=""/)
        if (!PENDING.render.some((id) => figure.includes(`data-ill="${DOSSIER}/${id}"`))) assert.match(img, /srcset="[^"]+-[0-9a-f]{8}\.webp 716w, [^"]+-[0-9a-f]{8}\.webp 1432w"/)
      }
    }
  })

  it("hands the script each clip's sources in the manifest's order, with the manifest's type strings", () => {
    for (const figure of figures) {
      const id = /data-ill="waste-collection\/([a-z0-9-]+)"/.exec(figure)![1]
      const manifest = manifests.get(id)!
      const data = JSON.parse(unescape(/data-clip="([^"]*)"/.exec(figure)![1]))
      assert.deepEqual(data.clips, manifest.clip.variants.map((v) => [`/dossiers/${DOSSIER}/illustrations/${id}/${v.file}`, v.type]))
      assert.deepEqual(data.size, [716, 956])
    }
  })
})

describe("the figures' script", () => {
  it("is within its budget, minified and gzipped", async () => {
    const out = await build({ entryPoints: [join(ROOT, "app/dossiers/illustration-script.tsx")], bundle: true, minify: true, format: "esm", external: ["react"], write: false, alias: { "@": ROOT }, jsx: "automatic", logLevel: "silent" })
    const bytes = gzipSync(out.outputFiles[0].contents, { level: 9 }).length
    assert.ok(bytes <= BUDGETS.script, `${bytes} B gzipped`)
  })

  it("fetches no manifest and names no clip: everything it needs is in the figure's own markup", () => {
    const source = readFileSync(join(ROOT, "app/dossiers/illustration-script.tsx"), "utf8")
    assert.doesNotMatch(source, /fetch\(|manifest|\.mp4|\.webm|autoplay\s*=|\.loop\s*=|controls/)
  })
})
