#!/usr/bin/env node
// Checks, in a real browser, how a deployed dossier page delivers its figures:
//
//   node scripts/check-dossier-delivery.mjs <url of the dossier page> [--fast]
//
// A phone-sized viewport (358 x 700 at 3x) on a throttled connection (DevTools' Slow 4G; --fast lifts it):
// nothing is fetched for a clip before its figure is in view; no hidden still is fetched in the player; one
// request per clip over a full scroll; no manifest is fetched; the layout does not shift; a clip shows its
// first frame within a second of reaching 60 % in view; it pauses when scrolled away and does not replay once
// ended; with reduced motion there is no video and no clip request; the plate is one colour in the poster, the
// first frame, the last frame and still 4; and a clip is served as video/mp4 with byte ranges and the immutable
// cache header. Prints one line per check and exits 1 if any fails.
import { chromium } from "playwright-core"
import sharp from "sharp"
import { existsSync } from "node:fs"

const url = process.argv[2]
if (!url || url.startsWith("--")) throw new Error("usage: node scripts/check-dossier-delivery.mjs <url> [--fast]")
const fast = process.argv.includes("--fast")
const PLATE = [226, 227, 230]
const VIEW = { width: 358, height: 700 }
const SLOW_4G = { offline: false, latency: 562.5, downloadThroughput: (1.6 * 1024 * 1024 * 0.9) / 8, uploadThroughput: (750 * 1024 * 0.9) / 8 }
const chrome = [process.env.CHROME_PATH, "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((p) => p && existsSync(p))

const results = []
const check = (name, ok, detail = "") => { results.push({ name, ok, detail }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`) }
const isClip = (u) => /\/illustrations\/[^/]+\/clip[^/]*\.(mp4|webm)(\?|$)/.test(u)
const isStill = (u) => /\/illustrations\/[^/]+\/still-/.test(u)
const isManifest = (u) => /\/illustrations\/[^/]+\/manifest\.json/.test(u)

const open = async (browser, { reducedMotion }) => {
  const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion })
  const page = await context.newPage()
  const requests = []
  page.on("request", (r) => requests.push(r.url()))
  const cdp = await context.newCDPSession(page)
  await cdp.send("Network.enable")
  if (!fast) await cdp.send("Network.emulateNetworkConditions", SLOW_4G)
  await page.addInitScript(() => {
    window.__cls = 0
    new PerformanceObserver((list) => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value }).observe({ type: "layout-shift", buffered: true })
  })
  await page.goto(url, { waitUntil: "load", timeout: 120000 })
  await page.waitForTimeout(1500)
  return { context, page, requests, cdp }
}
// The plate as an element shows it: the pixel nearest the plate's colour on a grid of points over the picture
// (the plate is wherever the scene leaves the backdrop bare; a frame with none of it in view has no plate to
// compare, and says so by coming back far from it).
const plateOf = async (locator) => {
  const { data, info } = await sharp(await locator.screenshot()).raw().toBuffer({ resolveWithObject: true })
  const off = (p) => Math.max(...p.map((v, k) => Math.abs(v - PLATE[k])))
  let best = null
  for (let gy = 1; gy < 24; gy++) for (let gx = 1; gx < 18; gx++) {
    const i = (Math.round((gy / 24) * info.height) * info.width + Math.round((gx / 18) * info.width)) * info.channels
    const p = [data[i], data[i + 1], data[i + 2]]
    if (!best || off(p) < off(best)) best = p
  }
  return best
}
const spread = (pixels) => Math.max(...[0, 1, 2].map((k) => Math.max(...pixels.map((p) => p[k])) - Math.min(...pixels.map((p) => p[k]))))

const browser = await chromium.launch({ executablePath: chrome, args: ["--no-sandbox"] })
try {
  // ------------------------------------------------------------ the player
  const { context, page, requests, cdp } = await open(browser, { reducedMotion: "no-preference" })
  const ids = await page.$$eval("figure.ill", (figs) => figs.map((f) => f.id))
  check("the page holds figures", ids.length > 0, `${ids.length} figures`)
  check("0 clip requests at load", requests.filter(isClip).length === 0, `${requests.filter(isClip).length}`)
  check("0 <video> elements at load", (await page.$$("figure.ill video")).length === 0)
  const faces = await page.$$eval("figure.ill", (figs) => figs.map((f) => getComputedStyle(f.querySelector(".ill-poster")).display !== "none" && getComputedStyle(f.querySelector("img[data-still]")).display === "none"))
  check("every figure shows the player face (poster on the stage, stills not displayed)", faces.every(Boolean))

  const plates = {}
  const firstFrame = []
  let pausedAway = true
  for (const id of ids) {
    const fig = page.locator(`#${id}`), stage = fig.locator(".ill-stage")
    // Bring the stage fully into view and time from 60 % in view to the first frame on screen.
    await page.evaluate((id) => {
      const fig = document.querySelector(`#${id}`), stage = fig.querySelector(".ill-stage"), mark = (window.__t ??= {})[id] = {}
      new IntersectionObserver(([e], io) => { if (e.isIntersecting) { mark.seen = performance.now(); io.disconnect() } }, { threshold: 0.6 }).observe(stage)
      new MutationObserver((_, mo) => { if (fig.classList.contains("has-video")) { mark.shown = performance.now(); mo.disconnect() } }).observe(fig, { attributes: true })
      window.scrollTo(0, stage.getBoundingClientRect().top + scrollY - 40)
    }, id)
    if (!plates[id]) plates[id] = {}
    plates[id].poster = await plateOf(stage)
    await page.waitForFunction((id) => window.__t[id].shown, id, { timeout: 30000 }).catch(() => {})
    const t = await page.evaluate((id) => window.__t[id], id)
    firstFrame.push({ id, ms: t.shown && t.seen ? Math.round(t.shown - t.seen) : null })
    await page.waitForTimeout(150)
    plates[id].first = await plateOf(stage)
    // Scroll it away: it must pause. (To the top, in one jump, so no other figure comes into view on the way
    // and the next one's timing starts from a clip that has not been asked for.)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(400)
    if (!(await fig.locator("video").evaluate((v) => v.paused))) pausedAway = false
  }
  check("60 % in view to first frame within 1 s", firstFrame.every((f) => f.ms !== null && f.ms <= 1000), firstFrame.map((f) => `${f.id.replace("fig-waste-collection-", "")} ${f.ms} ms`).join(", "))
  check("paused when scrolled away", pausedAway)
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(800)
  const clips = requests.filter(isClip)
  const perClip = Object.entries(clips.reduce((n, u) => ({ ...n, [u]: (n[u] ?? 0) + 1 }), {}))
  check("exactly 1 request per clip over a full scroll", perClip.length === ids.length && perClip.every(([, n]) => n === 1), `${perClip.length} clips, requests ${perClip.map(([, n]) => n).join("/")}`)
  check("0 hidden stills fetched in player mode", requests.filter(isStill).length === 0, `${requests.filter(isStill).length}`)
  check("0 manifest requests", requests.filter(isManifest).length === 0)

  // No replay once ended: the shortest clip is played to its end, left and come back to.
  const short = await page.$$eval("figure.ill", (figs) => figs.map((f) => ({ id: f.id, d: JSON.parse(f.dataset.clip).d })).sort((a, b) => a.d - b.d)[0])
  await page.evaluate((id) => window.scrollTo(0, document.querySelector(`#${id} .ill-stage`).getBoundingClientRect().top + scrollY - 40), short.id)
  await page.waitForFunction((id) => document.querySelector(`#${id} video`).ended, short.id, { timeout: (short.d + 30) * 1000 })
  const label = await page.locator(`#${short.id} button[data-act="play"]`).textContent()
  await page.evaluate(() => window.scrollBy(0, 1400)); await page.waitForTimeout(500)
  await page.evaluate((id) => window.scrollTo(0, document.querySelector(`#${id} .ill-stage`).getBoundingClientRect().top + scrollY - 40), short.id)
  await page.waitForTimeout(1500)
  const after = await page.locator(`#${short.id} video`).evaluate((v) => ({ ended: v.ended, paused: v.paused, t: v.currentTime, d: v.duration }))
  check("no replay after ended, resting on the last frame with Play", after.ended && after.paused && Math.abs(after.t - after.d) < 0.05 && label === "Play", `${short.id.replace("fig-waste-collection-", "")} at ${after.t.toFixed(2)} of ${after.d.toFixed(2)} s, button "${label}"`)
  check("CLS at 358 px", (await page.evaluate(() => window.__cls)) <= 0.01, (await page.evaluate(() => window.__cls)).toFixed(4))

  // The last frame of every clip (the network is no longer throttled: the counts above are taken).
  if (!fast) await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  for (const id of ids) {
    await page.evaluate((id) => window.scrollTo(0, document.querySelector(`#${id} .ill-stage`).getBoundingClientRect().top + scrollY - 40), id)
    await page.locator(`#${id} video`).evaluate(async (v) => { v.pause(); v.currentTime = v.duration - 0.001; await new Promise((ok) => v.addEventListener("seeked", ok, { once: true })) })
    await page.waitForTimeout(250)
    plates[id].last = await plateOf(page.locator(`#${id} .ill-stage`))
  }

  // One clip's response headers.
  const clipUrl = clips.find((u) => /\.mp4/.test(u)) ?? clips[0]
  if (clipUrl) {
    const whole = await context.request.get(clipUrl), part = await context.request.get(clipUrl, { headers: { Range: "bytes=0-99" } })
    const h = whole.headers()
    check("a clip answers content-type video/mp4", /^video\/mp4/.test(h["content-type"] ?? ""), h["content-type"])
    check("a clip answers accept-ranges: bytes", (h["accept-ranges"] ?? "") === "bytes", h["accept-ranges"] ?? "none")
    check("a clip answers 206 to a Range request", part.status() === 206, String(part.status()))
    check("a clip answers the immutable cache-control", /max-age=31536000/.test(h["cache-control"] ?? "") && /immutable/.test(h["cache-control"] ?? ""), h["cache-control"] ?? "none")
  } else check("a clip was requested, to read its headers", false)
  await context.close()

  // ------------------------------------------------------------ reduced motion
  const still = await open(browser, { reducedMotion: "reduce" })
  await still.page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 120)) } })
  await still.page.waitForTimeout(1500)
  check("reduced motion: 0 <video> elements", (await still.page.$$("figure.ill video")).length === 0)
  check("reduced motion: 0 clip requests", still.requests.filter(isClip).length === 0, `${still.requests.filter(isClip).length}`)
  check("reduced motion: the grid of stills, with a Play button", await still.page.$$eval("figure.ill", (figs) => figs.every((f) => getComputedStyle(f.querySelector("img[data-still]")).display !== "none" && getComputedStyle(f.querySelector(".ill-poster")).display === "none" && getComputedStyle(f.querySelector(".ill-ctl")).display !== "none")))
  if (!fast) await still.cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  for (const id of ids) {
    const img = still.page.locator(`#${id} .ill-stills > li:nth-child(4) img`)
    await img.scrollIntoViewIfNeeded()
    await still.page.waitForFunction((id) => { const i = document.querySelector(`#${id} .ill-stills > li:nth-child(4) img`); return i.complete && i.naturalWidth > 0 }, id, { timeout: 30000 })
    await still.page.waitForTimeout(150)
    plates[id].still4 = await plateOf(img)
  }
  await still.context.close()

  const off = Object.entries(plates).map(([id, p]) => {
    const all = [p.poster, p.first, p.last, p.still4]
    return { id: id.replace("fig-waste-collection-", ""), plate: Math.max(...all.map((px) => Math.max(...px.map((v, k) => Math.abs(v - PLATE[k]))))), spread: spread(all), all }
  })
  check("plate pixel of poster, first frame, last frame and still 4 within 2/255 of each other and of the plate", off.every((o) => o.plate <= 2 && o.spread <= 2), off.map((o) => `${o.id} ±${o.plate}/${o.spread}`).join(", "))
  if (off.some((o) => o.plate > 2 || o.spread > 2)) console.log(JSON.stringify(off.filter((o) => o.plate > 2 || o.spread > 2)))
} finally {
  await browser.close()
}
const failed = results.filter((r) => !r.ok)
console.log(`\n${results.length - failed.length} of ${results.length} checks pass${fast ? " (unthrottled)" : " (Slow 4G)"}`)
process.exit(failed.length ? 1 : 0)
