// How often the bin goes out: residual-waste collections per week, one bar per
// published schedule. A range is drawn as a solid bar to its low end and a
// hatched extension to its high end, so the uncertainty is a texture and not a
// colour; a schedule that publishes no frequency is labelled "not published" and
// gets no bar (never an estimate). The comparison the dossier opens with, Paris
// 11e against London, is its own panel, ahead of the other cities.
import * as Plot from "@observablehq/plot"
import { readCsv, readSources } from "../data.ts"
import { MAX_PER_WEEK } from "../city-fields.ts"
import { resolveSources, type SourcesFile } from "../schema.ts"
import type { CsvTable } from "../csv.ts"
import {
  TABLE_COLUMNS,
  asOfYears,
  cityRows,
  citedSources,
  systemLabel,
  tableRow,
  type CityRow,
} from "./city-rows.ts"
import { escapeXml as esc, finishSvg, hatchDefs, newDocument, withDefs } from "./dom.ts"
import type { ChartFigure } from "./types.ts"

type Bar = {
  label: string
  low?: number
  high?: number
  text: string
  note: string
}

const STYLE = {
  background: "transparent",
  color: "inherit",
  fontFamily: "var(--mono)",
  fontSize: "11px",
  overflow: "visible",
}

// The lead comparison: Paris 11e against London (any borough).
export const isLead = (city: string) => city === "Paris 11e" || city.startsWith("London")

const times = (n: number) => String(n).replace(/\.0$/, "")

// What tells two bars of the same city and system apart: the published window,
// or the start of the published note, exactly as written. When the sources give
// nothing to tell them apart by, the frequency itself does (see barsOf).
const descriptor = (row: CityRow) => row.raw.time_window.split(/[;(]/)[0].trim()

const barsOf = (rows: CityRow[]): Bar[] => {
  const crowded = new Map<string, number>()
  for (const row of rows) {
    const key = `${row.city}|${row.system}`
    crowded.set(key, (crowded.get(key) ?? 0) + 1)
  }
  const bars = rows.map((row): Bar => {
    const base = `${row.city} · ${systemLabel(row.system).toLowerCase()}`
    const label =
      (crowded.get(`${row.city}|${row.system}`) ?? 0) > 1 && descriptor(row)
        ? `${base} · ${descriptor(row)}`
        : base
    const f = row.frequency
    if (f.kind === "value")
      return { label, low: f.value, text: times(f.value), note: f.note ?? "" }
    if (f.kind === "range")
      return { label, low: f.low, high: f.high, text: `${times(f.low)}–${times(f.high)}`, note: f.note ?? "" }
    return { label, text: "not published", note: "" }
  })
  // The same schedule published twice (two sampled streets with one pattern)
  // is one bar; both rows stay in the table.
  const seen = new Set<string>()
  const unique = bars.filter((bar) => {
    const key = `${bar.label}|${bar.low}|${bar.high}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  // Two different frequencies under one label would overprint: say which is which.
  const labelled = new Map<string, number>()
  for (const bar of unique) labelled.set(bar.label, (labelled.get(bar.label) ?? 0) + 1)
  return unique.map((bar) =>
    (labelled.get(bar.label) ?? 0) > 1
      ? { ...bar, label: `${bar.label} · ${bar.text === "not published" ? bar.text : `${bar.text} a week`}` }
      : bar,
  )
}

const barsPlot = (bars: Bar[], label: string, hatchId: string) => {
  const svg = Plot.plot({
    document: newDocument(),
    width: 780,
    height: bars.length * 24 + 34,
    marginTop: 20,
    marginBottom: 6,
    marginLeft: 330,
    marginRight: 70,
    style: STYLE,
    x: {
      domain: [0, MAX_PER_WEEK],
      axis: "top",
      label: null,
      ticks: [0, 7, 14],
      tickSize: 3,
      grid: true,
    },
    y: { label: null, domain: bars.map((bar) => bar.label), tickSize: 0 },
    marks: [
      Plot.barX(bars.filter((bar) => bar.low !== undefined), {
        x1: 0,
        x2: "low",
        y: "label",
        fill: "var(--seq-3)",
        stroke: "var(--fg-3)",
        strokeWidth: 0.75,
        insetTop: 3,
        insetBottom: 3,
        title: (bar: Bar) => `${bar.label}: ${bar.text} a week${bar.note ? ` (${bar.note})` : ""}`,
      }),
      Plot.barX(bars.filter((bar) => bar.high !== undefined), {
        x1: "low",
        x2: "high",
        y: "label",
        fill: `url(#${hatchId})`,
        stroke: "var(--fg-3)",
        strokeWidth: 0.75,
        insetTop: 3,
        insetBottom: 3,
        title: (bar: Bar) => `${bar.label}: ${bar.text} a week (a range)`,
      }),
      Plot.text(bars, {
        x: (bar: Bar) => bar.high ?? bar.low ?? 0,
        y: "label",
        text: "text",
        dx: 6,
        textAnchor: "start",
        fill: "currentColor",
      }),
    ],
  })
  return withDefs(finishSvg(svg as never, { label }), hatchDefs(hatchId))
}

// The same bars as HTML, for a phone: the label sits above its bar, the bar takes
// the full width, and the value (a range included, "2–3") has a column of its
// own, so nothing is cut. A schedule with no published frequency has no bar and
// says so in words, as in the wide chart.
const pct = (n: number) => `${(Math.min(n, MAX_PER_WEEK) / MAX_PER_WEEK) * 100}%`

const narrowBars = (bars: Bar[], label: string) =>
  `<div data-bars><div data-scale aria-hidden="true"><span>0</span><span>7</span><span>14 a week</span></div><ol aria-label="${esc(label)}">${bars
    .map((bar) => {
      const title = `${bar.label}: ${bar.low === undefined ? "not published" : `${bar.text} a week${bar.note ? ` (${bar.note})` : ""}`}`
      if (bar.low === undefined)
        return `<li title="${esc(title)}"><p data-label>${esc(bar.label)}</p><p data-unpublished>not published</p></li>`
      return `<li title="${esc(title)}"><p data-label>${esc(bar.label)}</p><span data-track><span data-bar style="width:${pct(bar.low)}"></span>${
        bar.high === undefined
          ? ""
          : `<span data-bar-range style="left:${pct(bar.low)};width:${(Math.min(bar.high, MAX_PER_WEEK) - bar.low) / MAX_PER_WEEK * 100}%"></span>`
      }</span><span data-value>${esc(bar.text)}</span></li>`
    })
    .join("")}</ol></div>`

const describe = (bars: Bar[]) =>
  bars
    .map((bar) => `${bar.label}: ${bar.low === undefined ? "not published" : `${bar.text} a week`}`)
    .join("; ")

export const buildResidualFrequency = ({
  dossier,
  table,
  sources,
}: {
  dossier: string
  table: CsvTable
  sources: SourcesFile
}): ChartFigure => {
  const id = `${dossier}/residual-frequency`
  const residual = cityRows(table).filter((row) => row.stream === "residual")
  const csv = { href: `/dossiers/${dossier}/data/cities.csv`, filename: "cities.csv" }
  const columns = TABLE_COLUMNS

  if (residual.length === 0)
    return {
      id,
      width: "embed",
      headline: "Residual waste collection frequency: no city has been added yet.",
      empty: "No residual-waste schedule has been added to cities.csv yet.",
      plots: [],
      keys: [],
      caption: { source: [], year: "not yet loaded", unit: "collections per week" },
      table: { columns, rows: [] },
      csv,
    }

  const lead = barsOf(residual.filter((row) => isLead(row.city)))
  const rest = barsOf(residual.filter((row) => !isLead(row.city)))
  const values = [...lead, ...rest].flatMap((bar) => (bar.low === undefined ? [] : [bar.high ?? bar.low]))
  const lows = [...lead, ...rest].flatMap((bar) => (bar.low === undefined ? [] : [bar.low]))
  const unpublished = [...lead, ...rest].filter((bar) => bar.low === undefined).length

  const panels = [
    { title: "Paris 11e against London", bars: lead },
    { title: "Other cities", bars: rest },
  ].filter((panel) => panel.bars.length > 0)

  return {
    id,
    width: "embed",
    headline:
      values.length > 0
        ? `Residual waste is collected between ${times(Math.min(...lows))} and ${times(Math.max(...values))} times a week across ${lead.length + rest.length - unpublished} published schedules${unpublished ? `; ${unpublished} ${unpublished === 1 ? "publishes" : "publish"} no frequency` : ""}.`
        : "No residual-waste schedule publishes a frequency yet.",
    plots: panels.map((panel, i) => {
      const label = `Residual waste collections per week, ${panel.title.toLowerCase()}. ${describe(panel.bars)}.`
      return {
        title: panel.title,
        svg: barsPlot(panel.bars, label, `${dossier}-residual-frequency-range-${i}`),
        narrow: narrowBars(panel.bars, label),
      }
    }),
    keys: [
      { label: "Collections per week", bin: 3 },
      { label: "Range between two published figures", hatch: true },
    ],
    caption: {
      source: citedSources(residual, resolveSources(sources)).map(({ name, url }) => ({ name, url })),
      year: asOfYears(residual),
      unit: "residual collections per week",
      note: "“Not published” is a gap in the sources, never an estimate.",
    },
    table: { columns, rows: residual.map(tableRow) },
    csv,
  }
}

export const residualFrequency = async (dossier: string) =>
  buildResidualFrequency({
    dossier,
    table: await readCsv(dossier, "cities.csv"),
    sources: await readSources(dossier),
  })
