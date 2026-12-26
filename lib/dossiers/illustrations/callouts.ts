// A callout on the stage: an anchor (a world point the scene exposes, projected into the 358 x 478 stage when
// the figure was rendered), a dot on the part, a leader, and a pill hanging on a stage gutter. Labels sit on top
// of the render, in SVG, never in the pixels (spec §3). The rules, in one place and testable:
//   - the pill hangs 12 px from the left edge when dx < 0, from the right otherwise, never mid-image;
//   - its y is the anchor's y plus dy, kept 12 px inside the stage;
//   - the leader is a straight 1 px line from the dot to the pill's near edge.
import { escapeXml as e } from "../charts/dom.ts"

export type Callout = {
  key: string
  n: number
  label: string
  qualifier: string
  dx: number
  dy: number
  // The anchor in stage pixels at the step's still, or null where the scene did not expose it.
  at: [number, number] | null
}

export const STAGE = { width: 358, height: 478 }
export const GUTTER = 12

export const layout = (item: Callout, stage = STAGE) => {
  if (!item.at) return null
  const [x, y] = item.at
  const w = Math.max(item.label.length * 6.3, item.qualifier.length * 5.4) + 36
  const h = item.qualifier ? 34 : 22
  const left = item.dx < 0
  const bx = left ? GUTTER : stage.width - w - GUTTER
  const ly = Math.min(Math.max(y + item.dy, h / 2 + GUTTER), stage.height - h / 2 - GUTTER)
  const ex = left ? bx + w : bx
  return { x, y, w, h, bx, ly, ex, left, rx: h / 2 > 12 ? 9 : 11 }
}

const n1 = (v: number) => Number(v.toFixed(1))

export const calloutSvg = (item: Callout, stage = STAGE) => {
  const l = layout(item, stage)
  if (!l) return ""
  const row = item.qualifier ? l.ly - 7 : l.ly
  return [
    `<g class="ill-co" data-n="${item.n}">`,
    `<path class="lead" d="M${n1(l.x)} ${n1(l.y)} L${n1(l.ex)} ${n1(l.ly)}"/>`,
    `<circle class="dot" cx="${n1(l.x)}" cy="${n1(l.y)}" r="2.6"/>`,
    `<rect class="pill" x="${n1(l.bx)}" y="${n1(l.ly - l.h / 2)}" width="${n1(l.w)}" height="${l.h}" rx="${l.rx}"/>`,
    `<circle class="disc" cx="${n1(l.bx + 13)}" cy="${n1(row)}" r="7.5"/>`,
    `<text class="num" x="${n1(l.bx + 13)}" y="${n1(row + 0.5)}">${item.n}</text>`,
    `<text class="lab" x="${n1(l.bx + 26)}" y="${n1(row)}">${e(item.label)}</text>`,
    item.qualifier ? `<text class="q" x="${n1(l.bx + 26)}" y="${n1(l.ly + 8)}">${e(item.qualifier)}</text>` : "",
    `</g>`,
  ].join("")
}
