#!/usr/bin/env node
// Renders the dossier illustrations, locally and deterministically:
//
//   node scripts/render-illustrations.mjs [--only <id>] [--dossier waste-collection] [--jobs 4] [--meta-only]
//
// --meta-only refreshes the words and labels in each manifest without rendering (see refreshMeta).
//
// Each figure is bundled (three.js and the scene, by esbuild), loaded in headless Chromium on
// the software GPU (SwiftShader), and drawn frame by frame: every frame averages jittered
// passes (sub-pixel jitter, a jittered key light, a 1/45 s shutter). Frames are cut into chunks
// that render in parallel processes, then encoded to MP4 and WebM, and the four stills are
// rendered natively at 716 and 1432 px (the stage only: the labels are never in the pixels).
// Output goes to public/dossiers/<dossier>/illustrations/<id>/ and is committed. It is never
// rendered in CI or on Vercel; CI only recomputes the manifest hash.
import { build } from "esbuild"
import { chromium } from "playwright-core"
import sharp from "sharp"
import { createServer } from "node:http"
import { spawn, spawnSync } from "node:child_process"
import { existsSync } from "node:fs"
import { copyFile, mkdir, mkdtemp, readFile, rm, stat, writeFile, readdir } from "node:fs/promises"
import { cpus, tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { PLATE, SETTINGS, hashOf, pixelHashOf, metaFile, outputDir, sceneFile } from "../lib/dossiers/illustrations/render-config.ts"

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
  const hash = pixelHashOf(ROOT, dossier, id)
  const { fps, clip } = SETTINGS
  const count = Math.ceil(scene.duration * fps)
  try {
    const kept = JSON.parse(await readFile(join(dir, "pixels.json"), "utf8"))
    if (kept.hash === hash && kept.frames === count) return { scene, dir, frames, stills, count, anchors: kept.anchors, seconds: 0 }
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
  return { scene, dir, frames, stills, count, anchors, seconds: Math.round((Date.now() - t0) / 1000) }
}

// The posters of a figure that was rendered before it had any: the clip's first frame at both sizes.
const renderPosters = async (dossier, id) => {
  const final = join(ROOT, outputDir(dossier, id))
  const dir = await mkdtemp(join(tmpdir(), `ill-poster-${id}-`))
  await bundle(dossier, id, dir)
  const out = join(dir, "o"); await mkdir(out)
  const { clip } = SETTINGS
  await runWorkers(dir, out, SETTINGS.stills.widths.map((width) => ({ width, t: 0, passes: clip.passes, shutter: clip.shutter, name: `poster-${width}.png` })), 2)
  for (const width of SETTINGS.stills.widths) await sharp(join(out, `poster-${width}.png`)).webp({ quality: SETTINGS.stills.webpQuality }).toFile(join(final, `poster-${width}.webp`))
  await rm(dir, { recursive: true, force: true })
  console.log(`${id}: posters rendered`)
}

const renderFigure = async (dossier, id, jobs) => {
  const t0 = Date.now()
  const { scene, frames, stills, count, anchors, seconds: pixelSeconds } = await renderPixels(dossier, id, jobs)
  if (process.argv.includes("--pixels-only")) return console.log(JSON.stringify({ figure: id, frames: count, pixelSeconds }))
  const final = join(ROOT, outputDir(dossier, id))
  const { fps } = SETTINGS
  await rm(final, { recursive: true, force: true }); await mkdir(final, { recursive: true })
  const encode = (args, out) => sh("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(fps), "-i", join(frames, "f-%04d.png"), ...args, out])
  let crf = SETTINGS.mp4Crf.start
  for (;;) {
    encode(["-crf", String(crf), ...SETTINGS.mp4], join(final, "clip.mp4"))
    if ((await stat(join(final, "clip.mp4"))).size <= SETTINGS.budgetBytes || crf >= SETTINGS.mp4Crf.max) break
    crf++
  }
  // The WebM keeps to the same budget: its CRF (40 in SETTINGS) goes up a step at a time while it is over.
  let webmCrf = Number(SETTINGS.webm[SETTINGS.webm.indexOf("-crf") + 1])
  for (;;) {
    const args = SETTINGS.webm.map((a, i) => (SETTINGS.webm[i - 1] === "-crf" ? String(webmCrf) : a))
    encode(args, join(final, "clip.webm"))
    if ((await stat(join(final, "clip.webm"))).size <= SETTINGS.budgetBytes || webmCrf >= 52) break
    webmCrf += 2
  }
  for (const width of SETTINGS.stills.widths)
    for (let n = 1; n <= scene.stills.length; n++)
      await sharp(join(stills, `still-${n}-${width}.png`)).webp({ quality: SETTINGS.stills.webpQuality }).toFile(join(final, `still-${n}-${width}.webp`))

  const manifest = manifestOf(dossier, id, scene, anchors)
  await writeFile(join(final, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n")
  const size = async (f) => (await stat(join(final, f))).size
  console.log(JSON.stringify({
    figure: id, seconds: Math.round((Date.now() - t0) / 1000), pixelSeconds,
    frames: count, crf, webmCrf, mp4: await size("clip.mp4"), webm: await size("clip.webm"),
    stills716: await size("still-1-716.webp"), stills1432: await size("still-1-1432.webp"), hash: manifest.hash.slice(0, 12),
  }))
}

if (arg("worker")) await work()
else {
  const dossier = arg("dossier", "waste-collection")
  const only = arg("only")
  const dir = join(ROOT, "illustrations", dossier)
  const ids = (await readdir(dir, { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name).filter((id) => !only || id === only)
  if (!ids.length) throw new Error(`no figure to render (${only ?? "none found"})`)
  const jobs = Number(arg("jobs", Math.max(1, cpus().length)))
  for (const id of ids) await (process.argv.includes("--meta-only") ? refreshMeta(dossier, id) : process.argv.includes("--posters-only") ? renderPosters(dossier, id) : renderFigure(dossier, id, jobs))
}
