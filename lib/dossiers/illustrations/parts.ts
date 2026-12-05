// The vocabulary every illustration draws with, so that none invents its own:
// the three line weights of the visual language, the ground rule, a motion arrow,
// a label and its leader, and the shared <defs> (hatch, arrow). Colours are the
// dossier's CSS tokens only, so a theme change repaints it with no script.
//
// Language, in one paragraph: structure is a thin --fg-3 outline on --bg-2; what
// moves in this step is the heaviest stroke in the frame (--fg, 2.25) on --seq-2,
// and the caption names it, so it reads in greyscale; motion is a dashed --fg
// path with a solid arrowhead; a part whose geometry is not published is the
// hatch (the --hatch token the charts already use for "not published") inside a
// dashed outline, and carries the word "schematic" in its label.
//
// The figure parts (a loader, a sack, a bin, a truck) are not here yet: they are
// drawn with the illustrations, in the visual language that is approved for them.
import { escapeXml } from "../charts/dom.ts"

export const W = 260

export const STRUCTURE = 'stroke="var(--fg-3)" stroke-width="1.25" fill="var(--bg-2)" stroke-linejoin="round"'
export const ACTIVE = 'stroke="var(--fg)" stroke-width="2.25" fill="var(--seq-2)" stroke-linejoin="round"'
export const SCHEMATIC = 'stroke="var(--hatch)" stroke-width="1.25" stroke-dasharray="3 2" fill="url(#hatch)"'

export const ground = (y: number, x1 = 0, x2 = W) =>
  `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="var(--line-2)" stroke-width="1.5"/>`

export const move = (d: string) =>
  `<path d="${d}" fill="none" stroke="var(--fg)" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#arrow)"/>`

export const label = (x: number, y: number, text: string, anchor: "start" | "middle" | "end" = "start") =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}">${escapeXml(text)}</text>`

export const leader = (x1: number, y1: number, x2: number, y2: number) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--fg-3)" stroke-width="0.75"/>`

// What a frame holds until it is drawn: the hatch in a dashed outline and one
// label saying so. It states no geometry and no figure.
export const placeholder = (w: number, h: number, y0: number, text = "schematic: drawing to come") =>
  `<rect x="2" y="${y0 + 2}" width="${w - 4}" height="${h - 4}" rx="3" ${SCHEMATIC}/>` +
  `<rect x="${w / 2 - 74}" y="${y0 + h / 2 - 11}" width="148" height="22" rx="2" fill="var(--bg)"/>` +
  label(w / 2, y0 + h / 2 + 4, text, "middle")

// <defs> go once per page, in a hidden <svg>: an id repeated across inline SVGs
// is invalid, and a pattern or marker is found by id wherever it is drawn.
export const defsMarkup =
  `<defs>` +
  `<pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="var(--hatch)" stroke-width="1.2"/></pattern>` +
  `<marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--fg)"/></marker>` +
  `</defs>`
