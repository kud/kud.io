#!/usr/bin/env node
// Renders the dossier illustrations, locally and deterministically:
//
//   node scripts/render-illustrations.mjs [--only <id>] [--dossier waste-collection] [--jobs 4]
//        [--meta-only] [--pixels-only] [--no-vp9] [--preview <dir> [--at t,t | --from a --to b --step s] [--width px]]
//
// Each figure is bundled (three.js and the scene, by esbuild), loaded in headless Chromium on the software GPU
// (SwiftShader), and drawn frame by frame: every frame averages jittered passes (sub-pixel jitter, a jittered key
// light, a 1/45 s shutter; the jitter is the same for every frame, so a held frame is identical to the next and
// costs the encoder nothing). The lossless frames, stills and posters are kept in .cache, keyed by the scene's
// hash, so changing how a clip is encoded never renders it again.
//
// The encode: H.264 (and VP9, where it earns its place) at the highest CRF that still meets the quality floor,
// in tagged BT.709, under the budgets of lib/dossiers/illustrations/budgets.ts; a clip that cannot meet floor
// and budget stops the run. Files are named by their content hash and listed in the figure's manifest.json,
// with the encoder settings and the scores. Output goes to public/dossiers/<dossier>/illustrations/<id>/ and is
// committed. Nothing is rendered in CI or on Vercel; CI recomputes the hash and checks the files.
//
// A figure whose scene fails the continuity check (lib/dossiers/illustrations/continuity.ts) is refused before
// a frame is drawn.
//
// --meta-only refreshes the words and labels in each manifest without rendering (see refreshMeta).
import { build } from "esbuild"
import { chromium } from "playwright-core"
import sharp from "sharp"
import { createServer } from "node:http"
import { spawn, spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import { existsSync, readFileSync } from "node:fs"
import { copyFile, mkdir, mkdtemp, readFile, rm, stat, writeFile, readdir } from "node:fs/promises"
import { cpus, tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { BUDGETS, clipBudget } from "../lib/dossiers/illustrations/budgets.ts"
import { checkFigure, sentence } from "../lib/dossiers/illustrations/continuity.ts"
import { sourceType } from "../lib/dossiers/illustrations/probe.ts"
import { ENCODE, PLATE, SETTINGS, hashOf, metaFile, outputDir, sceneFile } from "../lib/dossiers/illustrations/render-config.ts"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i === -1 ? fallback : process.argv[i + 1]
}

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter(Boolean)
const chromePath = () => {
  const found = CHROME_CANDIDATES.find((path) => existsSync(path))
  if (!found) throw new Error("No Chromium found: set CHROME_PATH to a Chrome or Chromium binary")
  return found
}

// ---------------------------------------------------------------- the page
const bundle = async (dossier, id, dir) => {
  const entry = `
    import { createStudio, THREE } from ${JSON.stringify(join(ROOT, "lib/dossiers/illustrations/studio.ts"))}
    import * as S from ${JSON.stringify(join(ROOT, sceneFile(dossier, id)))}
    import * as Words from ${JSON.stringify(join(ROOT, metaFile(dossier, id)))}
    // The ambient-occlusion pass draws its noise from Math.random when it is made. Frames are shared between
    // processes, so an unseeded page gives each process its own grain and the clip flickers with it, frame to
    // frame, which no encoder can afford. One seeded generator (mulberry32) makes every process draw the same.
    { let a = ${SETTINGS.seed}; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
    const q = new URLSearchParams(location.search)
    const W = +q.get("w"), H = +q.get("h")
    const canvas = document.getElementById("c")
    canvas.style.width = W + "px"; canvas.style.height = H + "px"
    const studio = createStudio(canvas, W, H, 1)
    const sc = S.build(studio, {})
    window.renderAt = (t, samples, shutter) => { studio.render((ts) => sc.update(ts), t, { samples, shutter }); return true }
    // Each anchor of the scene, projected with the scene camera into a stage of sw x sh pixels.
    window.anchorsAt = (t, sw, sh) => {
      const fixed = Object.fromEntries(Object.entries(Words.anchors ?? {}).map(([key, p]) => [key, new THREE.Vector3(...p)]))
      const c = sc.update(t), cam = studio.camera
      cam.position.copy(c.pos); cam.lookAt(c.target); cam.fov = c.fov ?? 20; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true)
      const out = {}
      for (const [key, v] of Object.entries({ ...fixed, ...c.anchors })) { const p = v.clone().project(cam); out[key] = [(p.x + 1) / 2 * sw, (1 - p.y) / 2 * sh] }
      return out
    }
    window.ready = true
  `
  await build({
    stdin: { contents: entry, resolveDir: ROOT, loader: "ts", sourcefile: "entry.ts" },
    bundle: true, format: "esm", platform: "browser", target: "es2022", outfile: join(dir, "bundle.js"), logLevel: "error",
  })
  await writeFile(join(dir, "index.html"), `<!doctype html><meta charset="utf-8"><body style="margin:0;background:${SETTINGS.backdrop}"><canvas id="c"></canvas><script type="module" src="bundle.js"></script>`)
}

const serve = (dir) =>
  new Promise((ok) => {
    const server = createServer(async (req, res) => {
      try {
        const body = await readFile(join(dir, decodeURIComponent(req.url.split("?")[0])))
        res.writeHead(200, { "content-type": req.url.includes(".js") ? "text/javascript" : "text/html" }); res.end(body)
      } catch { res.writeHead(404); res.end() }
    }).listen(0, "127.0.0.1", () => ok(server))
  })

// ---------------------------------------------------------------- a worker: a list of (size, time) tasks
const work = async () => {
  const { dir, tasks, out, anchors: wantAnchors } = JSON.parse(await readFile(arg("worker"), "utf8"))
  const server = await serve(dir)
  const browser = await chromium.launch({
    executablePath: chromePath(),
    args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
  })
  const found = {}
  const started = Date.now()
  try {
    const bySize = new Map()
    for (const task of tasks) bySize.set(task.width, [...(bySize.get(task.width) ?? []), task])
    for (const [width, list] of bySize) {
      const height = Math.round((width * SETTINGS.clip.height) / SETTINGS.clip.width)
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
      page.on("pageerror", (e) => console.error("pageerror:", e.message))
      page.on("console", (m) => { if (m.type() === "error") console.error("console:", m.text()) })
      await page.goto(`http://127.0.0.1:${server.address().port}/index.html?w=${width}&h=${height}`)
      await page.waitForFunction(() => window.ready === true, null, { timeout: 120000 })
      for (const task of list) {
        if (!task.noRender) {
          await page.evaluate(([t, s, sh]) => window.renderAt(t, s, sh), [task.t, task.passes, task.shutter])
          await page.locator("canvas").screenshot({ path: join(out, task.name), timeout: 300000 })
        }
        if (wantAnchors && task.anchors) found[task.name] = await page.evaluate(([t, w, h]) => window.anchorsAt(t, w, h), [task.t, SETTINGS.stage.width, SETTINGS.stage.height])
      }
      await page.close()
    }
  } finally {
    await browser.close(); server.close()
  }
  await writeFile(join(out, `.worker-${process.pid}.json`), JSON.stringify({ anchors: found, seconds: (Date.now() - started) / 1000, tasks: tasks.length }))
}

// ---------------------------------------------------------------- the driver
const sh = (cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: "utf8" })
  if (r.status !== 0) throw new Error(`${cmd} failed: ${r.stderr?.slice(-600)}`)
}
const runWorkers = async (dir, out, tasks, jobs, anchors = false) => {
  const chunks = Array.from({ length: jobs }, () => [])
  tasks.forEach((task, i) => chunks[i % jobs].push(task))
  const results = await Promise.all(
    chunks.filter((c) => c.length).map(
      (chunk, k) =>
        new Promise(async (ok, fail) => {
          const file = join(dir, `tasks-${k}-${Date.now()}.json`)
          await writeFile(file, JSON.stringify({ dir, tasks: chunk, out, anchors }))
          const p = spawn(process.execPath, [fileURLToPath(import.meta.url), "--worker", file], { stdio: ["ignore", "inherit", "inherit"] })
          p.on("exit", (code) => (code === 0 ? ok() : fail(new Error(`worker ${k} exited ${code}`))))
        }),
    ),
  )
  void results
  const merged = {}
  let seconds = 0
  for (const f of (await readdir(out)).filter((n) => n.startsWith(".worker-"))) {
    const r = JSON.parse(await readFile(join(out, f), "utf8")); Object.assign(merged, r.anchors); seconds += r.seconds
    await rm(join(out, f))
  }
  return { anchors: merged, cpuSeconds: seconds }
}


// A scene with its words: meta.ts holds the captions, the labels and when they show, and is read here directly,
// so a word can change without touching the scene (and its hash).
const load = async (dossier, id) => ({
  ...(await import(pathToFileURL(join(ROOT, sceneFile(dossier, id))).href)),
  ...(await import(pathToFileURL(join(ROOT, metaFile(dossier, id))).href + `?m=${Date.now()}`)),
})

// The manifest of a figure: the render's facts and everything the page prints around it. `files` names what was
// written: the clip variants in <source> order, the posters and the stills by width.
const manifestOf = (dossier, id, scene, anchors, files, base = {}) => {
  const first = anchors[`still-1-${SETTINGS.stills.widths[0]}.png`] ?? {}
  return {
    id: `${dossier}/${id}`,
    duration: scene.duration,
    fps: SETTINGS.fps,
    clip: { width: SETTINGS.clip.width, height: SETTINGS.clip.height, variants: files.variants },
    posters: files.posters,
    stills: scene.stills.map((t, i) => ({ n: i + 1, t, files: files.stills[i] })),
    steps: scene.steps,
    stage: [SETTINGS.stage.width, SETTINGS.stage.height],
    meta: scene.meta,
    captions: scene.captions,
    // Each callout of each step, with the anchor projected into the stage at the still time. A step's callouts
    // show from `from` (or the step's own window) and fade at `until` (the last step's stay unless it has one).
    callouts: scene.callouts.map((items, step) => ({
      n: step + 1,
      from: scene.calloutFrom?.[step] ?? null,
      until: scene.calloutUntil?.[step] ?? null,
      items: items.map(([key, n, label, qualifier, dx, dy]) => ({ key, n, label, qualifier, dx, dy, at: anchors[`still-${step + 1}-${SETTINGS.stills.widths[0]}.png`]?.[key] ?? null })),
    })),
    // Labels that stay on the stage for the whole figure, each at its anchor (projected at the first still) plus
    // an offset in stage pixels.
    labels: (scene.labels ?? []).map(([key, text, dx, dy]) => ({ key, text, at: first[key] ? [Math.round((first[key][0] + dx) * 10) / 10, Math.round((first[key][1] + dy) * 10) / 10] : null })),
    backdrop: PLATE,
    sources: scene.meta.sources,
    hash: hashOf(ROOT, dossier, id),
    ...base,
  }
}

// Refreshes the words and labels of a rendered figure without rendering: the anchors are projected again, the
// pixels and the files are left alone. It refuses when the scene changed since its render, because that needs a
// render.
const refreshMeta = async (dossier, id) => {
  const final = join(ROOT, outputDir(dossier, id))
  const old = JSON.parse(await readFile(join(final, "manifest.json"), "utf8"))
  if (old.hash !== hashOf(ROOT, dossier, id)) throw new Error(`${id}: the scene changed since its render; render it (npm run render:illustrations -- --only ${id})`)
  const scene = await load(dossier, id)
  const dir = await mkdtemp(join(tmpdir(), `ill-meta-${id}-`))
  await bundle(dossier, id, dir)
  const out = join(dir, "o"); await mkdir(out)
  const tasks = scene.stills.map((t, i) => ({ width: SETTINGS.stills.widths[0], t, noRender: true, anchors: true, name: `still-${i + 1}-${SETTINGS.stills.widths[0]}.png` }))
  const { anchors } = await runWorkers(dir, out, tasks, 1, true)
  const files = { variants: old.clip.variants, posters: old.posters, stills: old.stills.map((s) => s.files) }
  const manifest = manifestOf(dossier, id, scene, anchors, files, { hash: old.hash, ...(old.encode ? { encode: old.encode } : {}) })
  await writeFile(join(final, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n")
  await rm(dir, { recursive: true, force: true })
  console.log(`${id}: words and labels refreshed`)
}

// The pixels of a figure, lossless, kept out of the repository in .cache/illustrations/<dossier>/<id>/: every clip
// frame, the stills and the large poster as PNG, and the anchors of each still. They are keyed by the pixel hash
// (the scene's files, three.js and the render settings), so an encode never renders again what has not changed.
const cacheDir = (dossier, id) => join(ROOT, ".cache", "illustrations", dossier, id)
const renderPixels = async (dossier, id, jobs) => {
  const scene = await load(dossier, id)
  const dir = cacheDir(dossier, id), frames = join(dir, "frames"), stills = join(dir, "stills")
  const hash = hashOf(ROOT, dossier, id)
  const { fps, clip } = SETTINGS
  const count = Math.ceil(scene.duration * fps)
  try {
    const kept = JSON.parse(await readFile(join(dir, "pixels.json"), "utf8"))
    if (kept.hash === hash && kept.frames === count) return { scene, dir, frames, stills, count, hash, anchors: kept.anchors, seconds: 0 }
  } catch { /* nothing kept: render */ }
  const t0 = Date.now()
  const work_ = await mkdtemp(join(tmpdir(), `ill-${id}-`))
  await bundle(dossier, id, work_)
  await rm(dir, { recursive: true, force: true })
  await mkdir(frames, { recursive: true }); await mkdir(stills, { recursive: true })
  const frameTasks = Array.from({ length: count }, (_, i) => ({ width: clip.width, t: i / fps, passes: clip.passes, shutter: clip.shutter, name: `f-${String(i).padStart(4, "0")}.png` }))
  await runWorkers(work_, frames, frameTasks, jobs)
  const stillTasks = SETTINGS.stills.widths.flatMap((width) =>
    scene.stills.map((t, i) => ({ width, t, passes: SETTINGS.stills.passes, shutter: clip.shutter, name: `still-${i + 1}-${width}.png`, anchors: width === SETTINGS.stills.widths[0] })),
  )
  // The poster is the clip's first frame: frame 0 itself at the clip's size, and the same frame rendered at
  // the large size with the clip's passes.
  const big = SETTINGS.stills.widths.at(-1)
  stillTasks.push({ width: big, t: 0, passes: clip.passes, shutter: clip.shutter, name: `poster-${big}.png` })
  const { anchors } = await runWorkers(work_, stills, stillTasks, jobs, true)
  await copyFile(join(frames, "f-0000.png"), join(stills, `poster-${clip.width}.png`))
  await writeFile(join(dir, "pixels.json"), JSON.stringify({ hash, frames: count, anchors }))
  await rm(work_, { recursive: true, force: true })
  return { scene, dir, frames, stills, count, hash, anchors, seconds: Math.round((Date.now() - t0) / 1000) }
}

// A look at a scene while it is being worked on: frames at chosen times, small and with few passes, as PNG in
// a directory of the caller's. --preview <dir> with --at "1,2.5" or --from/--to/--step, and --width.
const preview = async (dossier, id, jobs, out) => {
  const dir = await mkdtemp(join(tmpdir(), `ill-preview-${id}-`))
  await bundle(dossier, id, dir)
  await mkdir(out, { recursive: true })
  const from = Number(arg("from", 0)), to = Number(arg("to", (await load(dossier, id)).duration)), step = Number(arg("step", 0.25))
  const times = arg("at") ? arg("at").split(",").map(Number) : Array.from({ length: Math.floor((to - from) / step + 1e-6) + 1 }, (_, i) => from + i * step)
  const width = Number(arg("width", 358))
  await runWorkers(dir, out, times.map((t) => ({ width, t, passes: Number(arg("passes", 2)), shutter: SETTINGS.clip.shutter, name: `p-${t.toFixed(3).padStart(7, "0")}.png` })), jobs)
  await rm(dir, { recursive: true, force: true })
  console.log(`${id}: ${times.length} preview frames in ${out}`)
}

// ---------------------------------------------------------------- the encode
const sha8 = async (file) => createHash("sha256").update(await readFile(file)).digest("hex").slice(0, 8)
const input = (frames) => ["-framerate", String(SETTINGS.fps), "-i", join(frames, "f-%04d.png")]

// SSIM of an encoded clip against its lossless frames, the frames taken through the same conversion as the
// encoder's: the mean over the clip and the worst frame. Both sides are renumbered by frame first: a WebM keeps
// its times in milliseconds, and paired by time its frames would each meet the frame before.
const scoreOf = (clip, frames) => {
  const stats = `${clip}.ssim`
  sh("ffmpeg", ["-loglevel", "error", "-i", clip, ...input(frames), "-lavfi", `[0:v]settb=1/${SETTINGS.fps},setpts=N[enc];[1:v]${ENCODE.filter},settb=1/${SETTINGS.fps},setpts=N[ref];[enc][ref]ssim=stats_file=${stats}`, "-f", "null", "-"])
  const all = readFileSync(stats, "utf8").trim().split("\n").map((line) => Number(/All:([\d.]+)/.exec(line)[1]))
  return { mean: Number((all.reduce((a, b) => a + b, 0) / all.length).toFixed(5)), min: Number(Math.min(...all).toFixed(5)), frames: all.length, all }
}
const zoneArgs = (zones) => (zones ? ["-x264-params", `zones=${zones}`] : [])
const encoders = {
  h264: (frames, out, crf, tune, zones) =>
    sh("ffmpeg", ["-y", "-loglevel", "error", ...input(frames), "-vf", ENCODE.filter, ...ENCODE.h264, ...(tune ? ENCODE.h264Tune : []), "-crf", String(crf), ...zoneArgs(zones), ...ENCODE.common, ...ENCODE.mp4, out]),
  vp9: (frames, out, crf) => {
    const args = [...input(frames), "-vf", ENCODE.filter, ...ENCODE.vp9, "-crf", String(crf), ...ENCODE.common, "-passlogfile", `${out}.pass`]
    sh("ffmpeg", ["-y", "-loglevel", "error", ...args, "-pass", "1", "-f", "null", "-"])
    sh("ffmpeg", ["-y", "-loglevel", "error", ...args, "-pass", "2", out])
  },
}
// The highest CRF on the grid whose clip still meets the floor, by bisection (quality falls as the CRF rises).
// Null when even the lowest CRF of the range does not meet it.
// `zones` (H.264 only) gives named frame ranges a larger share of the bitrate; `floor` is the floor to meet.
const searchCrf = async (codec, frames, work, { tune = false, expect = 0, zones = "", floor = BUDGETS.floor } = {}) => {
  const [lo, hi, step] = ENCODE.crf[codec], ext = codec === "h264" ? "mp4" : "webm"
  const tried = new Map()
  const attempt = async (crf) => {
    if (tried.has(crf)) return tried.get(crf)
    const file = join(work, `${codec}${tune ? "-tune" : ""}${zones ? `-z${createHash("sha256").update(zones + JSON.stringify(floor)).digest("hex").slice(0, 6)}` : floor === BUDGETS.floor ? "" : "-mean"}-${crf}.${ext}`)
    encoders[codec](frames, file, crf, tune, zones)
    const ssim = scoreOf(file, frames)
    if (expect && ssim.frames !== expect) throw new Error(`${file}: ${ssim.frames} frames scored, ${expect} expected`)
    const r = { codec, crf, tune, zones, file, bytes: (await stat(file)).size, ssim, ok: ssim.mean >= floor.mean && ssim.min >= floor.min }
    tried.set(crf, r)
    return r
  }
  let a = 0, b = Math.round((hi - lo) / step) // indices on the grid; a is known good once tried
  if (!(await attempt(lo)).ok) return null
  if ((await attempt(hi)).ok) return attempt(hi)
  while (b - a > 1) { const m = (a + b) >> 1; if ((await attempt(lo + m * step)).ok) a = m; else b = m }
  return attempt(lo + a * step)
}

// A clip whose mean is fine but whose few hardest frames (a fast camera move, say) hold the whole clip down to
// a low CRF is given help where it is hard, not everywhere: the frames under the worst-frame floor at the CRF
// the mean alone would allow, with a margin either side, get a larger share of the bitrate (x264 zones), by the
// smallest factor that brings them over the floor. The floor itself is unchanged. Null when no factor does it.
const ZONE = { margin: 4, join: 8, factors: [1.5, 2, 2.5, 3, 4] }
const searchZoned = async (frames, work, tune, expect) => {
  const byMean = await searchCrf("h264", frames, work, { tune, expect, floor: { mean: BUDGETS.floor.mean, min: 0 } })
  if (!byMean) return null
  const hard = byMean.ssim.all.map((v, i) => (v < BUDGETS.floor.min ? i : -1)).filter((i) => i >= 0)
  if (!hard.length || hard.length > expect / 5) return null
  const ranges = []
  for (const i of hard) { const last = ranges.at(-1); if (last && i - last[1] <= ZONE.join) last[1] = i; else ranges.push([i, i]) }
  for (const factor of ZONE.factors) {
    const zones = ranges.map(([a, b]) => `${Math.max(0, a - ZONE.margin)},${Math.min(expect - 1, b + ZONE.margin)},b=${factor}`).join("/")
    const found = await searchCrf("h264", frames, work, { tune, expect, zones })
    if (found && found.crf >= byMean.crf - 1) return found
  }
  return null
}

// A figure: its pixels (rendered, or kept from the last render of the same scene), then the clips, the posters
// and the stills under content-hashed names, then the manifest. What was there before is removed.
const renderFigure = async (dossier, id, jobs) => {
  const t0 = Date.now()
  // No figure is rendered or encoded while its scene fails the continuity check.
  const incidents = await checkFigure(ROOT, dossier, id)
  if (incidents.length && !process.argv.includes("--pixels-only")) throw new Error(`${id} fails the continuity check and is not rendered:\n  ${incidents.map(sentence).join("\n  ")}\n(node scripts/check-continuity.mjs --only ${id})`)
  const { scene, frames, stills, count, hash, anchors, seconds: pixelSeconds } = await renderPixels(dossier, id, jobs)
  if (process.argv.includes("--pixels-only")) return console.log(JSON.stringify({ figure: id, frames: count, pixelSeconds }))
  const final = join(ROOT, outputDir(dossier, id))
  const work = await mkdtemp(join(tmpdir(), `ill-encode-${id}-`))

  // H.264, with and without the animation tune: each at the highest CRF that meets the floor, the smaller kept.
  const plain = await searchCrf("h264", frames, work, { expect: count }), tuned = await searchCrf("h264", frames, work, { tune: true, expect: count })
  let h264 = [plain, tuned].filter(Boolean).sort((x, y) => x.bytes - y.bytes)[0]
  if (h264 && h264.bytes > clipBudget("h264", scene.duration)) h264 = (await searchZoned(frames, work, h264.tune, count)) ?? h264
  const refuse = (what) => { throw new Error(`${id}: ${what}. This goes back to whoever owns the figure, not to a higher CRF.`) }
  if (!h264) refuse(`H.264 does not meet the floor (SSIM mean ${BUDGETS.floor.mean}, worst frame ${BUDGETS.floor.min}) at CRF ${ENCODE.crf.h264[0]}`)
  if (h264.bytes > clipBudget("h264", scene.duration)) refuse(`H.264 at the floor is ${h264.bytes} B (CRF ${h264.crf}), over its budget of ${clipBudget("h264", scene.duration)} B`)
  // VP9 at the same floor, kept only where it is at least a fifth smaller than the H.264 and within its own budget.
  const vp9 = process.argv.includes("--no-vp9") ? null : await searchCrf("vp9", frames, work, { expect: count })
  const saving = vp9 ? Number((1 - vp9.bytes / h264.bytes).toFixed(4)) : null
  const keepVp9 = Boolean(vp9) && saving >= BUDGETS.vp9Saving && vp9.bytes <= clipBudget("vp9", scene.duration)

  await rm(final, { recursive: true, force: true }); await mkdir(final, { recursive: true })
  const place = async (from, stem, ext) => { const name = `${stem}-${await sha8(from)}.${ext}`; await copyFile(from, join(final, name)); return name }
  const variants = []
  for (const clip of [keepVp9 ? vp9 : null, h264].filter(Boolean)) {
    const file = await place(clip.file, "clip", clip.codec === "h264" ? "mp4" : "webm")
    variants.push({ file, type: sourceType(join(final, file)), bytes: clip.bytes })
  }
  const webp = async (name, stem) => { const tmp = join(work, `${stem}.webp`); await sharp(join(stills, name)).webp({ quality: SETTINGS.stills.webpQuality }).toFile(tmp); return place(tmp, stem, "webp") }
  const files = { variants, posters: {}, stills: scene.stills.map(() => ({})) }
  for (const width of SETTINGS.stills.widths) {
    files.posters[width] = await webp(`poster-${width}.png`, `poster-${width}`)
    for (let n = 1; n <= scene.stills.length; n++) files.stills[n - 1][width] = await webp(`still-${n}-${width}.png`, `still-${n}-${width}`)
  }
  for (const width of SETTINGS.stills.widths)
    for (const file of [files.posters[width], ...files.stills.map((s) => s[width])])
      if ((await stat(join(final, file))).size > BUDGETS.image[width]) refuse(`${file} is over the ${BUDGETS.image[width]} B budget of a ${width} px image`)

  const note = (c) => c && { crf: c.crf, bytes: c.bytes, ssim: { mean: c.ssim.mean, min: c.ssim.min } }
  const encode = {
    floor: BUDGETS.floor,
    filter: ENCODE.filter,
    h264: { args: [...ENCODE.h264, ...(h264.tune ? ENCODE.h264Tune : []), ...zoneArgs(h264.zones), ...ENCODE.common, ...ENCODE.mp4], tune: h264.tune ? "animation" : null, ...(h264.zones ? { zones: h264.zones } : {}), ...note(h264), other: note([plain, tuned].find((c) => c && c.tune !== h264.tune) ?? null) },
    vp9: vp9 ? { args: [...ENCODE.vp9, ...ENCODE.common], ...note(vp9), saving, shipped: keepVp9 } : null,
  }
  // The hash is the one the pixels were rendered under, whatever has been edited since.
  const manifest = manifestOf(dossier, id, scene, anchors, files, { hash, encode })
  await writeFile(join(final, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n")
  await rm(work, { recursive: true, force: true })
  console.log(JSON.stringify({ figure: id, seconds: Math.round((Date.now() - t0) / 1000), pixelSeconds, frames: count, h264: note(h264), tune: h264.tune, zones: h264.zones || undefined, vp9: note(vp9), saving, shipped: variants.map((v) => v.type), hash: manifest.hash.slice(0, 12) }))
}

if (arg("worker")) await work()
else {
  const dossier = arg("dossier", "waste-collection")
  const only = arg("only")
  const dir = join(ROOT, "illustrations", dossier)
  const ids = (await readdir(dir, { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name).filter((id) => !only || id === only)
  if (!ids.length) throw new Error(`no figure to render (${only ?? "none found"})`)
  const jobs = Number(arg("jobs", Math.max(1, cpus().length)))
  if (arg("preview")) for (const id of ids) await preview(dossier, id, jobs, resolve(arg("preview")))
  else for (const id of ids) await (process.argv.includes("--meta-only") ? refreshMeta(dossier, id) : renderFigure(dossier, id, jobs))
}
