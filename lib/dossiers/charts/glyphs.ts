import { escapeXml } from "./dom.ts"

// The marks the schedule grid and its key share: one shape per collection
// system, so a system reads by its outline and never by a colour. Every glyph is
// drawn in the same 12 by 12 box and shown at one size (--glyph in
// app/dossiers/dossier.module.css), whether it sits alone in a day, beside a
// second mark, or in the key.
const star = Array.from({ length: 10 }, (_, i) => {
  const radius = i % 2 === 0 ? 5.8 : 2.5
  const angle = (Math.PI / 5) * i - Math.PI / 2
  return `${(6 + radius * Math.cos(angle)).toFixed(2)},${(6 + radius * Math.sin(angle)).toFixed(2)}`
}).join(" ")

const SHAPE: Record<string, string> = {
  kerbside_bin: `<circle cx="6" cy="6" r="5"/>`,
  kerbside_bag: `<rect x="1.2" y="1.2" width="9.6" height="9.6"/>`,
  drop_off: `<polygon points="6,0.8 11.4,10.8 0.6,10.8"/>`,
  underground: `<polygon points="6,0.4 11.6,6 6,11.6 0.4,6"/>`,
  pneumatic: `<polygon points="4.3,0.8 7.7,0.8 7.7,4.3 11.2,4.3 11.2,7.7 7.7,7.7 7.7,11.2 4.3,11.2 4.3,7.7 0.8,7.7 0.8,4.3 4.3,4.3"/>`,
  door_to_door: `<polygon points="${star}"/>`,
  informal: `<path d="M6 6.2V11.4M6 6.2L1.4 1.2M6 6.2L10.6 1.2" fill="none" stroke="currentColor" stroke-width="2.6"/>`,
}

export const hasGlyph = (system: string) => system in SHAPE

// Plain markup, so the same glyph can sit in a grid cell or a key. The title is
// the tooltip; the figure's own text and table carry the same words.
export const glyphSvg = (system: string, title = "") =>
  `<svg data-glyph viewBox="0 0 12 12" fill="currentColor" aria-hidden="true" focusable="false">${
    title ? `<title>${escapeXml(title)}</title>` : ""
  }${SHAPE[system]}</svg>`
