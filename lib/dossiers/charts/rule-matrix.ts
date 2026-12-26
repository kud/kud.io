// The shared drawing of a text matrix: places down the side, and in each cell a
// rule as the sources word it, or a hatched "not published", or a plain "not
// applicable". Nothing is ranked or scored. It is the cell grammar of the fleet
// matrix, for cells that hold a sentence rather than a figure.
//
// A cell is read from its text by its first words: "not published" is a gap (the
// pages read do not say), "not applicable" is a rule that does not exist (there
// is no container to put out). What follows those words, if anything, is the
// cell's own scope and is shown under the label, so the label can stay a label.
import { resolveSources, type SourcesFile } from "../schema.ts"
import { escapeXml as e } from "./dom.ts"
import type { ChartSource } from "./types.ts"

export type Entry = { text: string; scope?: string; ids?: string[] }
export type MatrixRow = {
  place: string
  // What the row describes, in a few words, under the place.
  system?: string
  cells: Entry[][]
}

const GAP = "not published"
const NOT_APPLICABLE = "not applicable"

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

// "not applicable: no container" and "not published (an assisted collection)"
// both split into a label and what is left, with the separators dropped.
const remainder = (text: string, label: string) =>
  text
    .slice(label.length)
    .replace(/^\s*[:(,]?\s*/, "")
    .replace(/\)\s*$/, "")
    .trim()

const entryHtml = (entry: Entry) => {
  const ids = entry.ids?.length ? `<span data-ids>${e(entry.ids.join(" · "))}</span>` : ""
  const lower = entry.text.toLowerCase()
  for (const [label, attribute] of [
    [GAP, "data-missing"],
    [NOT_APPLICABLE, "data-na"],
  ] as const) {
    if (!lower.startsWith(label)) continue
    const rest = remainder(entry.text, label) || entry.scope || ""
    // The marker is not data-gap: that one hatches a whole fleet-matrix cell.
    // A gap is a hatched patch carrying the words; a rule that does not exist is
    // plain muted text. Both say what they are, so neither relies on its look.
    const mark =
      label === GAP
        ? `<span data-patch><span>${label}</span></span>`
        : `<span data-v data-quiet>${label}</span>`
    return `<div data-entry ${attribute}>${mark}${rest ? `<span data-scope>${e(rest)}</span>` : ""}${ids}</div>`
  }
  return `<div data-entry><span data-v>${e(sentence(entry.text))}</span>${entry.scope ? `<span data-scope>${e(entry.scope)}</span>` : ""}${ids}</div>`
}

export const matrixHtml = ({
  label,
  columns,
  rows,
}: {
  label: string
  columns: string[]
  rows: MatrixRow[]
}) =>
  `<div data-matrix data-cols="${columns.length}" role="group" aria-label="${e(label)}"><div data-mhead aria-hidden="true"><span>Place</span>${columns
    .map((column) => `<span>${e(column)}</span>`)
    .join("")}</div>${rows
    .map(
      (row) =>
        `<div data-mrow><p data-city>${e(row.place)}${row.system ? `<span data-system>${e(row.system)}</span>` : ""}</p>${row.cells
          .map(
            (cell, i) =>
              `<div data-mcell data-col="${e(columns[i])}">${cell.map(entryHtml).join("")}</div>`,
          )
          .join("")}</div>`,
    )
    .join("")}</div>`

// The pages a matrix cites, as the figure's source line wants them.
export const sourcesOf = (ids: string[], file: SourcesFile): ChartSource[] => {
  const all = resolveSources(file)
  return [...new Set(ids)]
    .filter((id) => all[id])
    .map((id) => ({ name: `${all[id].publisher}, ${all[id].title}`, url: all[id].url }))
}

// The years the cited pages state, as a range; "undated" where none states one.
export const yearsOf = (asOf: string[]) => {
  const years = asOf
    .flatMap((cell) => cell.split("|"))
    .flatMap((date) => {
      const year = /^(\d{4})/.exec(date.trim())?.[1]
      return year ? [Number(year)] : []
    })
  if (years.length === 0) return "undated"
  const [lo, hi] = [Math.min(...years), Math.max(...years)]
  return lo === hi ? String(lo) : `${lo}–${hi}, by row`
}

export const idsOf = (field: string) =>
  field
    .split("|")
    .map((id) => id.trim())
    .filter(Boolean)
