// An illustration as markup: the same <figure> anatomy as a chart (a headline, the
// graphic, a mono source line), with the graphic a row of frames. Plain HTML and
// inline SVG, never an <img>, so the page's colour tokens reach every stroke and
// the dark theme needs no second file. The step number and caption are HTML, so
// they reflow; only short part labels live inside the SVG.
import { escapeXml as e } from "../charts/dom.ts"
import { defsMarkup, W } from "./parts.ts"
import type { BuiltIllustration } from "./index.ts"

// Hidden, never display:none (a pattern or marker defined in a display:none <svg>
// is not found in Chrome or Firefox), and emitted once per page, because an id
// repeated across inline SVGs is invalid.
export const defsSvg = `<svg data-defs width="0" height="0" aria-hidden="true" focusable="false">${defsMarkup}</svg>`

const swatch = (inner: string) =>
  `<svg viewBox="0 0 28 14" width="28" height="14" aria-hidden="true" focusable="false">${inner}</svg>`

// The same three rows under every figure.
const LEGEND = [
  [
    swatch('<rect x="2" y="2" width="24" height="10" rx="2" stroke="var(--fg)" stroke-width="2.25" fill="var(--seq-2)"/>'),
    "What moves in this step",
  ],
  [
    swatch(
      '<path d="M2 7 H19" stroke="var(--fg)" stroke-width="1.5" stroke-dasharray="4 3" fill="none"/><path d="M18 3 L26 7 L18 11 z" fill="var(--fg)"/>',
    ),
    "Direction of motion",
  ],
  [
    swatch('<rect x="2" y="2" width="24" height="10" rx="2" stroke="var(--hatch)" stroke-width="1.25" stroke-dasharray="3 2" fill="url(#hatch)"/>'),
    "Schematic: geometry not published",
  ],
] as const

const legendHtml = `<ul data-role="legend" aria-label="Key">${LEGEND.map(([mark, text]) => `<li>${mark}${text}</li>`).join("")}</ul>`

export const illustrationHtml = (
  { id, illustration, sources }: BuiltIllustration,
  { defs }: { defs: boolean },
) => {
  const slug = id.replace("/", "-")
  const layout = illustration.layout ?? "sequence"
  const width = illustration.viewBox.w ?? W
  const link = (s: { id: string; name: string; url: string }) =>
    `<li><a href="${e(s.url)}">${e(s.name)}</a> (${e(s.id)})</li>`

  const frames = illustration.frames
    .map((frame, i) => {
      const step = layout === "sequence" ? i + 1 : undefined
      const label = [step === undefined ? "" : `${step}. `, frame.caption, frame.note ? `. ${frame.note}` : ""].join("")
      return `<li><div data-role="step">${step === undefined ? "" : `<span>${step}</span> `}${e(frame.caption)}</div><svg viewBox="0 ${illustration.viewBox.y0} ${width} ${illustration.viewBox.h}" role="img" aria-label="${e(label)}">${frame.body}</svg>${frame.note ? `<p data-role="note">${e(frame.note)}</p>` : ""}</li>`
    })
    .join("")

  return [
    defs ? defsSvg : "",
    `<figure data-illustration="${e(id)}" data-width="full" data-layout="${layout}" id="fig-${e(slug)}" aria-labelledby="fig-${e(slug)}-headline">`,
    `<p data-role="headline" id="fig-${e(slug)}-headline">${e(illustration.headline)}</p>`,
    `<ol data-role="frames">${frames}</ol>`,
    legendHtml,
    `<figcaption data-role="source"><span>${e(illustration.source)}</span>${
      sources.length
        ? ` <details data-role="sources"><summary>${sources.length} published ${sources.length === 1 ? "source" : "sources"}</summary><ul>${sources.map(link).join("")}</ul></details>`
        : ""
    }</figcaption>`,
    `</figure>`,
  ].join("")
}
