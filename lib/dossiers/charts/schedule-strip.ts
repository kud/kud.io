// The weekly clock: for each city a grid of seven days by waste stream, with a
// mark on every day something is collected. The mark's SHAPE says which system
// does it (bin, bag, drop-off, underground, pneumatic, door to door, informal),
// so no meaning rests on colour. Driven by cities.csv.
//
// Only a single, fixed weekly pattern can be drawn. A row whose days are
// alternatives (by section or sector), a rule ("recycling day") or an
// appointment is not on the grid; it is in the table, as published. With no
// rows at all the grid is empty and says so.
import * as Plot from "@observablehq/plot"
import { readCsv, readSources } from "../data.ts"
import { DAYS } from "../city-fields.ts"
import { STREAMS, SYSTEMS, resolveSources, type SourcesFile } from "../schema.ts"
import type { CsvTable } from "../csv.ts"
import {
  STREAM_LABEL,
  SYSTEM_LABEL,
  TABLE_COLUMNS,
  asOfYears,
  cityRows,
  citedSources,
  systemLabel,
  tableRow,
  type CityRow,
} from "./city-rows.ts"
import { finishSvg, newDocument } from "./dom.ts"
import type { ChartFigure } from "./types.ts"

// One Plot symbol per system, all distinguishable in outline at 12px.
export const SYSTEM_SYMBOL: Record<string, string> = {
  kerbside_bin: "circle",
  kerbside_bag: "square",
  drop_off: "triangle",
  underground: "diamond",
  pneumatic: "cross",
  door_to_door: "star",
  informal: "wye",
}

const STYLE = {
  background: "transparent",
  color: "inherit",
  fontFamily: "var(--mono)",
  fontSize: "11px",
  overflow: "visible",
}

type Mark = {
  city: string
  stream: string
  system: string
  day: string
  slot: number
  title: string
}

const isDrawable = (row: CityRow) =>
  row.days.kind === "single" && row.system in SYSTEM_SYMBOL

const windowText = (row: CityRow) =>
  row.window.kind === "times"
    ? row.window.windows.map((window) => window.replace("-", "–")).join(" / ")
    : ""

// Two systems can share a stream and a day (a bin and a bag): each takes its
// own slot, drawn side by side, so neither hides the other.
const marksOf = (rows: CityRow[]): Mark[] => {
  const cells = new Map<string, string[]>()
  const marks: Omit<Mark, "slot">[] = []
  for (const row of rows) {
    if (row.days.kind !== "single") continue
    for (const day of row.days.days) {
      const cell = `${row.stream}|${day}`
      const systems = cells.get(cell) ?? []
      if (systems.includes(row.system)) continue
      cells.set(cell, [...systems, row.system])
      marks.push({
        city: row.city,
        stream: row.stream,
        system: row.system,
        day,
        title: `${row.city}, ${row.stream}: ${systemLabel(row.system)}, ${row.days.days.join(" ")}${windowText(row) ? `, ${windowText(row)}` : ""}`,
      })
    }
  }
  return marks.map((mark) => ({
    ...mark,
    slot: (cells.get(`${mark.stream}|${mark.day}`) ?? []).indexOf(mark.system),
  }))
}

const gridPlot = (rows: CityRow[], label: string) => {
  const marks = marksOf(rows)
  const slots = Math.max(1, ...marks.map((mark) => mark.slot + 1))
  // One label per stream: two rows of one stream (two sampled streets, a bin and
  // a bag) would otherwise print their windows on top of each other.
  const hours = STREAMS.flatMap((stream) => {
    const windows = [
      ...new Set(
        rows
          .filter((row) => row.stream === stream && isDrawable(row) && windowText(row))
          .map(windowText),
      ),
    ]
    return windows.length ? [{ stream, text: windows.sort().join(" / ") }] : []
  })
  const svg = Plot.plot({
    document: newDocument(),
    width: 780,
    height: 5 * 34 + 30,
    marginTop: 26,
    marginBottom: 4,
    marginLeft: 70,
    marginRight: 190,
    style: STYLE,
    x: { domain: [...DAYS, "Hours"], axis: "top", label: null, tickSize: 0, padding: 0.15 },
    y: {
      domain: [...STREAMS],
      label: null,
      tickSize: 0,
      tickFormat: (stream: string) => STREAM_LABEL[stream],
      padding: 0.15,
    },
    symbol: {
      domain: [...SYSTEMS],
      range: SYSTEMS.map((system) => SYSTEM_SYMBOL[system]),
    },
    marks: [
      Plot.cell(
        STREAMS.flatMap((stream) => DAYS.map((day) => ({ stream, day }))),
        { x: "day", y: "stream", fill: "none", stroke: "var(--line-2)", strokeWidth: 1, rx: 4 },
      ),
      ...Array.from({ length: slots }, (_, slot) =>
        Plot.dot(
          marks.filter((mark) => mark.slot === slot),
          {
            x: "day",
            y: "stream",
            symbol: "system",
            r: slots > 1 ? 5 : 7,
            dx: (slot - (slots - 1) / 2) * 13,
            fill: "currentColor",
            stroke: "var(--bg)",
            strokeWidth: 1,
            title: "title",
          },
        ),
      ),
      Plot.text(hours, {
        x: () => "Hours",
        y: "stream",
        text: "text",
        fill: "currentColor",
      }),
    ],
  })
  return finishSvg(svg as never, { label })
}

const KEY_COLUMNS = 3

const keyPlot = (systems: string[]) => {
  const items = systems.map((system, i) => ({
    system,
    column: i % KEY_COLUMNS,
    row: Math.floor(i / KEY_COLUMNS),
  }))
  const rows = Math.ceil(systems.length / KEY_COLUMNS)
  const svg = Plot.plot({
    document: newDocument(),
    width: 780,
    height: rows * 24 + 4,
    margin: 0,
    marginLeft: 4,
    style: STYLE,
    x: { axis: null, domain: [0, KEY_COLUMNS] },
    y: { axis: null, domain: [0, rows], reverse: true },
    symbol: {
      domain: [...SYSTEMS],
      range: SYSTEMS.map((system) => SYSTEM_SYMBOL[system]),
    },
    marks: [
      Plot.dot(items, {
        x: (d: { column: number }) => d.column + 0.02,
        y: (d: { row: number }) => d.row + 0.5,
        symbol: "system",
        r: 6,
        fill: "currentColor",
      }),
      Plot.text(items, {
        x: (d: { column: number }) => d.column + 0.02,
        y: (d: { row: number }) => d.row + 0.5,
        dx: 12,
        text: (d: { system: string }) => SYSTEM_LABEL[d.system],
        textAnchor: "start",
        fill: "currentColor",
      }),
    ],
  })
  return finishSvg(svg as never, { label: "Key to the symbols", decorative: true })
}

export const buildScheduleStrip = ({
  dossier,
  table,
  sources,
}: {
  dossier: string
  table: CsvTable
  sources: SourcesFile
}): ChartFigure => {
  const id = `${dossier}/schedule-strip`
  const rows = cityRows(table)
  const all = resolveSources(sources)
  const csv = { href: `/dossiers/${dossier}/data/cities.csv`, filename: "cities.csv" }
  const tableOut = { columns: TABLE_COLUMNS, rows: rows.map(tableRow) }

  if (rows.length === 0)
    return {
      id,
      width: "embed",
      headline: "Collection schedules: no city has been added yet.",
      empty:
        "The city schedules are still being researched, so the grid below is empty. It fills from cities.csv as each city is sourced.",
      plots: [
        {
          svg: gridPlot([], "An empty weekly grid of seven days by five waste streams: no city schedule has been added yet."),
        },
      ],
      keys: [],
      caption: { source: [], year: "not yet loaded", unit: "collections per week" },
      table: tableOut,
      csv,
    }

  const cities = [...new Set(rows.map((row) => row.city))]
  const drawable = cities.filter((city) =>
    rows.some((row) => row.city === city && isDrawable(row)),
  )
  const panels = drawable.map((city) => {
    const own = rows.filter((row) => row.city === city)
    const drawn = own.filter(isDrawable)
    const left = own.length - drawn.length
    return {
      title: `${city} · as of ${asOfYears(own)}${left > 0 ? ` · ${left} more ${left === 1 ? "row" : "rows"} in the table` : ""}`,
      svg: gridPlot(
        own,
        `Weekly collection schedule for ${city}: ${drawn.map((row) => `${row.stream} on ${row.days.kind === "single" ? row.days.days.join(", ") : ""} by ${systemLabel(row.system).toLowerCase()}`).join("; ")}.`,
      ),
    }
  })
  const systems = [...new Set(rows.filter(isDrawable).map((row) => row.system))]

  return {
    id,
    width: "embed",
    headline: `${drawable.length} of ${cities.length} cities publish a fixed weekly pattern that fits a grid; the rest publish set-out windows, sectors or booking rules.`,
    plots: [...panels, { svg: keyPlot(systems) }],
    keys: [],
    caption: {
      source: citedSources(rows, all).map(({ name, url }) => ({ name, url })),
      year: asOfYears(rows),
      unit: "collections per week",
      note: "Rows that are not a fixed weekly pattern are in the table.",
    },
    table: tableOut,
    csv,
  }
}

export const scheduleStrip = async (dossier: string) =>
  buildScheduleStrip({
    dossier,
    table: await readCsv(dossier, "cities.csv"),
    sources: await readSources(dossier),
  })
