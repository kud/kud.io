// An illustration as markup (spec §2). The baseline needs no JavaScript and carries every fact: four stills,
// each with its callouts and its caption, a key, the timing note and the source ids. A shared script of about a
// kilobyte (app/dossiers/illustration-script.tsx) adds the clip on top, only when the visitor has not asked for
// reduced motion; the stills are what remains without it. Labels are SVG over the render, never in its pixels.
import { escapeXml as e } from "../charts/dom.ts"
import { calloutSvg, STAGE } from "./callouts.ts"
import type { BuiltIllustration } from "./index.ts"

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

export const illustrationHtml = ({ id, manifest, sources, base }: BuiltIllustration) => {
  const { meta, captions, callouts, steps } = manifest
  const slug = id.replace("/", "-")
  const sizes = manifest.stills[0]?.src ?? [716, 1432]
  const still = (n: number, w: number) => `${base}/still-${n}-${w}.webp`

  const stills = manifest.stills
    .map((s, i) => {
      const c = captions[i]
      const overlay = callouts[i].items.map((item) => calloutSvg(item, { width: STAGE.width, height: STAGE.height })).join("")
      return `<li data-step="${s.n}"><img src="${still(s.n, sizes[0])}" srcset="${sizes.map((w) => `${still(s.n, w)} ${w}w`).join(", ")}" sizes="(min-width: 560px) 340px, 358px" width="${manifest.clip.width}" height="${manifest.clip.height}" loading="lazy" decoding="async" alt="${e(`${c.n}. ${c.title}: ${c.body}`)}"><svg class="ill-callouts" viewBox="0 0 ${STAGE.width} ${STAGE.height}" aria-hidden="true" focusable="false">${overlay}</svg><div class="ill-cap" aria-hidden="true"><span class="ill-n">${c.n}</span><div><h3>${e(c.title)}</h3><p>${e(c.body)}</p></div></div></li>`
    })
    .join("")
  const text = captions.map((c) => `<li data-step="${c.n}"><span class="ill-n">${c.n}</span><h3>${e(c.title)}</h3><p>${e(c.body)}</p></li>`).join("")
  const key = meta.key.map((k) => `<span><b data-mark="${k.mark}" aria-hidden="true"></b>${e(k.label)}</span>`).join("")
  const noise = meta.noise?.length
    ? `<ol class="ill-noise" aria-label="Noise by phase, not published">${meta.noise.map((p) => `<li data-from="${p.from}" data-to="${p.to}"><span>${e(p.label)}</span><i aria-hidden="true"></i><b>dB(A): not published</b></li>`).join("")}</ol>`
    : ""
  const ids = compactIds(manifest.sources)
  const links = sources.length
    ? `<details data-role="sources"><summary>${sources.length} published ${sources.length === 1 ? "source" : "sources"}</summary><ul>${sources.map((s) => `<li><a href="${e(s.url)}">${e(s.name)}</a> (${e(s.id)})</li>`).join("")}</ul></details>`
    : ""

  return [
    `<figure class="ill" data-ill="${e(id)}" id="fig-${e(slug)}" aria-labelledby="fig-${e(slug)}-eyebrow"`,
    ` data-duration="${manifest.duration}" data-steps="${e(JSON.stringify(steps))}" data-still-times="${e(JSON.stringify(manifest.stills.map((s) => s.t)))}"`,
    ` data-from="${e(JSON.stringify(callouts.map((c) => c.from)))}" data-mp4="${base}/${manifest.clip.mp4}" data-webm="${base}/${manifest.clip.webm}" data-poster="${still(1, sizes[0])}">`,
    `<header class="ill-eyebrow" id="fig-${e(slug)}-eyebrow"><span>Fig. ${meta.fig} · ${e(meta.title)}</span><span>${e(meta.place)}</span></header>`,
    `<div class="ill-stage"><ol class="ill-stills">${stills}</ol></div>`,
    `<div class="ill-ticks" aria-hidden="true">${steps.map(() => "<i></i>").join("")}</div>`,
    `<ol class="ill-steps">${text}</ol>`,
    `<p class="ill-key">${key}</p>`,
    noise,
    `<footer><span class="ill-ctl"><button type="button" data-act="pause" hidden>Pause</button><button type="button" data-act="replay" hidden>Replay</button></span><span class="ill-src">${e(meta.timing)}${ids ? `<br>${e(ids)}` : ""}</span></footer>`,
    links,
    `</figure>`,
  ].join("")
}
