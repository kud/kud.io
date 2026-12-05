// Observable Plot draws into a DOM, and a build has none. linkedom supplies a
// light one; the finished <svg> is serialised straight back to a string, so
// nothing of it ships to the browser but markup.
import { parseHTML } from "linkedom"
import type { ChartKey } from "./types.ts"

export const newDocument = () =>
  parseHTML("<!doctype html><html><body></body></html>").document

type Svg = {
  setAttribute: (name: string, value: string) => void
  removeAttribute: (name: string) => void
  outerHTML: string
}

// Plot's own sizing rules would fight the page's: the figure CSS owns the
// width (an svg here is only ever 100% of its column), so the intrinsic size
// is kept as a viewBox and the width and height attributes dropped.
export const finishSvg = (
  svg: Svg,
  { label, decorative }: { label: string; decorative?: boolean },
) => {
  const width = (svg as unknown as { getAttribute: (n: string) => string | null }).getAttribute("width")
  const height = (svg as unknown as { getAttribute: (n: string) => string | null }).getAttribute("height")
  if (width && height) svg.setAttribute("viewBox", `0 0 ${width} ${height}`)
  svg.removeAttribute("width")
  svg.removeAttribute("height")
  if (decorative) {
    svg.setAttribute("aria-hidden", "true")
  } else {
    svg.setAttribute("role", "img")
    svg.setAttribute("aria-label", label)
  }
  return svg.outerHTML
}

// The fill for a country with no figure: a hatch, so "no data" is a texture
// and not just a grey. Defined per svg, with a unique id, because a url(#id)
// resolves against the whole page.
export const hatchDefs = (id: string) =>
  `<defs><pattern id="${id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="var(--bg-2)"/><line x1="0" y1="0" x2="0" y2="5" stroke="var(--hatch, var(--fg-3))" stroke-width="1.2"/></pattern></defs>`

export const withDefs = (svg: string, defs: string) =>
  svg.replace(/(<svg\b[^>]*>)/, `$1${defs}`)

// Plot colours by value; the dossiers colour by band, through CSS variables.
export const BAND = (bin: number) => `var(--seq-${bin})`

export const escapeXml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")

export const keyText = (key: ChartKey) => key.label
