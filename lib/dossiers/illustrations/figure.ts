// An illustration as markup (spec §2). The page carries every fact without JavaScript: four stills, each with its
// callouts and its caption, a key, the timing note and the source ids. The stylesheet picks one of two faces
// before first paint: a grid of the four stills (no script, or reduced motion), or a stage holding the clip's
// first frame as a poster, on which a shared script of about a kilobyte (app/dossiers/illustration-script.tsx)
// plays the clip. Labels are SVG over the render, never in its pixels.
import { escapeXml as e } from "../charts/dom.ts"
import { calloutSvg, STAGE } from "./callouts.ts"
import type { BuiltIllustration, NoisePhase } from "./index.ts"

// "AMS-03, AMS-04, AMS-06, STD-33" as "AMS-03 · 04 · 06 · STD-33".
export const compactIds = (ids: string[]) => {
  let last = ""
  return ids
    .map((id) => {
      const [prefix, number] = id.split("-")
      const out = prefix === last ? number : id
      last = prefix
      return out
    })
    .join(" · ")
}

// The noise strip of figure 01 (spec §7): the measured diesel baseline per phase, LAeq,1min at 7 m, City of
// Vincent field report. Arrive and leave are not measured and are hatched, full height, as "unknown". The levels
// are the figure's own facts and live here, never in the render; the scene only says when each phase plays.
export const NOISE = {
  width: 358,
  plot: 40,
  floor: 50,
  top: 80,
  levels: {
    idle: { low: 63, high: 64, label: "IDLE" },
    "wheel-wait": { low: 63, high: 64, label: "WHEEL · WAIT" },
    "lift-tip": { low: 73, high: 75, label: "LIFT · TIP" },
    compact: { low: 74, high: 76, label: "COMPACT" },
  } as Record<string, { low: number; high: number; label: string }>,
  caveat:
    "Diesel rear loaders, LAeq,1min at 7 m, from one field measurement for an Australian council (City of Vincent, WA, 2022), not a London street. Bars start at 50 dB(A), the background there. Widths follow the clip, not measured durations. Hatched: not measured. No electric or ePTO figure is published.",
  source: "Noise: City of Vincent Noise Management Plan, Lloyd George Acoustics 22027140-01d, Table 3.1, 7 Apr 2022 (N9, N10).",
}
const CHAR = 6.7 // mono 10.5 px, uppercase, 0.04 em tracking: the advance of one character, measured server side
const GAP = 6

export const noiseSvg = (segments: { phase: NoisePhase; from: number; to: number }[], duration: number) => {
  const W = NOISE.width, H = 84, P = NOISE.plot, y = (db: number) => P - ((db - NOISE.floor) * P) / (NOISE.top - NOISE.floor)
  const x = (t: number) => (t / duration) * W
  const rects: string[] = []
  const desc: string[] = []
  const widest: Record<string, { from: number; to: number }> = {}
  for (const s of segments) {
    const x0 = x(s.from) + (s.from > 0 ? 0.5 : 0), w = x(s.to) - x(s.from) - (s.from > 0 ? 0.5 : 0) - (s.to < duration ? 0.5 : 0)
    const lv = NOISE.levels[s.phase]
    if (!lv) {
      rects.push(`<rect class="ill-hatch" x="${x0.toFixed(2)}" y="0" width="${w.toFixed(2)}" height="${P}" fill="url(#ill-noise-hatch)"/>`)
      desc.push(`${s.phase}: not measured`)
      continue
    }
    rects.push(`<rect class="ill-bar" x="${x0.toFixed(2)}" y="${y(lv.low).toFixed(2)}" width="${w.toFixed(2)}" height="${(P - y(lv.low)).toFixed(2)}"/>`)
    rects.push(`<rect class="ill-range" x="${(x0 + 0.5).toFixed(2)}" y="${y(lv.high).toFixed(2)}" width="${Math.max(0, w - 1).toFixed(2)}" height="${(y(lv.low) - y(lv.high)).toFixed(2)}"/>`)
    desc.push(`${s.phase}: ${lv.low}–${lv.high} dB(A)`)
    const best = widest[s.phase]
    if (!best || s.to - s.from > best.to - best.from) widest[s.phase] = { from: s.from, to: s.to }
  }
  // Each label is a block of two lines (the phase, then its range), centred on one axis under the longest
  // segment of its phase. Left to right, each block is pushed right until it clears the one before by 6 px; then
  // right to left, pulled back inside the right edge with the same gap; then clamped to the left edge. Both lines
  // of a block always move together, and none is shrunk, abbreviated or dropped.
  const blocks = Object.entries(widest)
    .map(([phase, { from, to }]) => {
      const lv = NOISE.levels[phase], range = `${lv.low}–${lv.high}`
      return { lines: [lv.label, range], half: (Math.max(lv.label.length, range.length) * CHAR) / 2, cx: x((from + to) / 2) }
    })
    .sort((a, b) => a.cx - b.cx)
  for (let i = 1; i < blocks.length; i++) blocks[i].cx = Math.max(blocks[i].cx, blocks[i - 1].cx + blocks[i - 1].half + blocks[i].half + GAP)
  const last = blocks[blocks.length - 1]
  if (last) last.cx = Math.min(last.cx, W - last.half)
  for (let i = blocks.length - 2; i >= 0; i--) blocks[i].cx = Math.min(blocks[i].cx, blocks[i + 1].cx - blocks[i + 1].half - blocks[i].half - GAP)
  if (blocks[0]) blocks[0].cx = Math.max(blocks[0].cx, blocks[0].half)
  const labels = blocks
    .map((b) => b.lines.map((line, k) => `<text class="ill-nlab" x="${b.cx.toFixed(1)}" y="${53 + k * 12}" text-anchor="middle">${e(line)}</text>`).join(""))
    .join("")
  return [
    `<svg class="ill-noise" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" data-duration="${duration}">`,
    `<title>Noise during the stop, diesel lorry</title><desc>${e(desc.join("; "))}</desc>`,
    `<defs><pattern id="ill-noise-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="4"/></pattern></defs>`,
    rects.join(""),
    `<text class="ill-nunit" x="2" y="9">DIESEL · dB(A)</text>`,
    labels,
    `<rect class="ill-alt" x="0" y="72" width="${W}" height="12" fill="url(#ill-noise-hatch)"/>`,
    `<rect class="ill-altplate" x="0" y="72" width="${(("ELECTRIC OR ePTO · NOT MEASURED".length * CHAR) + 8).toFixed(0)}" height="12"/>`,
    `<text class="ill-nlab" x="4" y="81">ELECTRIC OR ePTO · NOT MEASURED</text>`,
    `<line class="ill-ph" x1="0" y1="0" x2="0" y2="${P}" />`,
    `</svg>`,
  ].join("")
}

// What the browser is told about an image on the stage. In the player the stage is the column, 560 px at most;
// in the grid a still is the column on a phone and half of it from 480 px up.
const STAGE_SIZES = "(min-width: 596px) 560px, calc(100vw - 36px)"
const STILL_SIZES = "(min-width: 596px) 270px, (min-width: 516px) calc(50vw - 28px), calc(100vw - 36px)"

// n is the figure's place in the page: counted from the fences when the page is built, never stored.
export const illustrationHtml = ({ id, manifest, sources, base }: BuiltIllustration, n: number) => {
  const { meta, captions, callouts, steps, clip } = manifest
  const slug = id.replace("/", "-")
  const srcset = (files: Record<string, string>) => Object.entries(files).map(([w, file]) => `${base}/${file} ${w}w`).join(", ")
  const small = (files: Record<string, string>) => `${base}/${Object.values(files)[0]}`
  const size = `width="${clip.width}" height="${clip.height}" loading="lazy" decoding="async"`
  // Labels that stay for the whole figure (the panels of the last one), in HTML over the picture.
  const labels = manifest.labels?.length
    ? `<div class="ill-labels" aria-hidden="true">${manifest.labels.map((l) => (l.at ? `<span style="left:${((l.at[0] / STAGE.width) * 100).toFixed(2)}%;top:${((l.at[1] / STAGE.height) * 100).toFixed(2)}%">${e(l.text)}</span>` : "")).join("")}</div>`
    : ""

  // The caption beside each still is its text equivalent, so the image itself says nothing more (alt="").
  const stills = manifest.stills
    .map((s, i) => {
      const c = captions[i]
      const overlay = callouts[i].items.map((item) => calloutSvg(item, { width: STAGE.width, height: STAGE.height })).join("")
      return `<li data-step="${s.n}"><img data-still src="${small(s.files)}" srcset="${srcset(s.files)}" sizes="${STILL_SIZES}" ${size} alt="">${labels}<svg class="ill-callouts" viewBox="0 0 ${STAGE.width} ${STAGE.height}" aria-hidden="true" focusable="false">${overlay}</svg><div class="ill-cap" aria-hidden="true"><span class="ill-n">${c.n}</span><div><h3>${e(c.title)}</h3><p>${e(c.body)}</p></div></div></li>`
    })
    .join("")
  const text = captions.map((c, i) => `<li data-step="${c.n}"${i ? "" : ' class="is-active"'}><span class="ill-n">${c.n}</span><h3>${e(c.title)}</h3><p>${e(c.body)}</p></li>`).join("")
  const key = meta.key.map((k) => `<span><b data-mark="${k.mark}" aria-hidden="true"></b>${e(k.label)}</span>`).join("")
  const noise = meta.noise?.length
    ? `<div class="ill-noisebox">${noiseSvg(meta.noise, manifest.duration)}<p class="ill-nocap">${e(NOISE.caveat)}</p><p class="ill-nosrc">${e(NOISE.source)}</p></div>`
    : ""
  const ids = compactIds(manifest.sources)
  const links = sources.length
    ? `<details data-role="sources"><summary>${sources.length} published ${sources.length === 1 ? "source" : "sources"}</summary><ul>${sources.map((s) => `<li><a href="${e(s.url)}">${e(s.name)}</a> (${e(s.id)})</li>`).join("")}</ul></details>`
    : ""
  // What the script needs, and no more: the clip's sources in order, the steps, when each still and each set of
  // callouts falls. There is no <video> in the page until the script makes one, and nothing is fetched for it.
  const data = {
    d: manifest.duration,
    steps,
    stills: manifest.stills.map((s) => s.t),
    from: callouts.map((c) => c.from),
    until: callouts.map((c) => c.until ?? null),
    clips: clip.variants.map((v) => [`${base}/${v.file}`, v.type]),
    size: [clip.width, clip.height],
  }

  return [
    `<figure class="ill" data-ill="${e(id)}" id="fig-${e(slug)}" aria-labelledby="fig-${e(slug)}-eyebrow" data-clip="${e(JSON.stringify(data))}">`,
    `<header class="ill-eyebrow" id="fig-${e(slug)}-eyebrow"><span>Fig. ${n} · ${e(meta.title)}</span><span>${e(meta.place)}</span></header>`,
    `<div class="ill-stage"><img class="ill-poster" data-poster src="${small(manifest.posters)}" srcset="${srcset(manifest.posters)}" sizes="${STAGE_SIZES}" ${size} alt=""><ol class="ill-stills">${stills}</ol></div>`,
    noise,
    `<div class="ill-ticks" aria-hidden="true">${steps.map(() => "<i></i>").join("")}</div>`,
    `<ol class="ill-steps">${text}</ol>`,
    `<p class="ill-key">${key}</p>`,
    `<footer><span class="ill-ctl"><button type="button" data-act="play">Play</button><button type="button" data-act="replay">Replay</button></span><span class="ill-src">${e(meta.timing)}${ids ? `<br>${e(ids)}` : ""}</span></footer>`,
    links,
    `</figure>`,
  ].join("")
}
