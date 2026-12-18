// The weekly clock: for each city a grid of seven days by waste stream, with a
// mark on every day something is collected. The mark's SHAPE says which system
// does it (bin, bag, drop-off, underground, pneumatic, door to door, informal),
// so no meaning rests on colour. Driven by cities.csv.
//
// Only a single, fixed weekly pattern can be drawn. A stream whose rule is not
// one (alternatives by section or sector, a set-out window, a booking) is a
// hatched bar across the whole week, labelled "in the table": never blank
// cells, which would read as "not collected". A blank cell means a day with no
// collection in the pattern drawn. A stream with no row at all is left out.
//
// The grid is HTML (CSS grid), not an <svg>: it has to reflow. On a phone the
// day headings shrink to a letter and the hours drop to a line of their own;
// on a desktop the hours keep a fixed gutter and two windows stack in it.
import { readCsv, readSources } from "../data.ts"
import { DAYS } from "../city-fields.ts"
import { STREAMS, resolveSources, type SourcesFile } from "../schema.ts"
import type { CsvTable } from "../csv.ts"
import {
  STREAM_LABEL,
  TABLE_COLUMNS,
  asOfYears,
  cityRows,
  citedSources,
  systemLabel,
  tableRow,
  type CityRow,
} from "./city-rows.ts"
import { escapeXml as e } from "./dom.ts"
import { glyphSvg, hasGlyph } from "./glyphs.ts"
import type { ChartFigure, ChartKey } from "./types.ts"

const isDrawable = (row: CityRow) =>
  row.days.kind === "single" && hasGlyph(row.system)

const windowsOf = (row: CityRow) =>
  row.window.kind === "times"
    ? row.window.windows.map((window) => window.replace("-", "–"))
    : []

// One mark per system per day: two systems can share a stream and a day (a bin
// and a bag), and sit side by side in the cell at the same size.
type Mark = { system: string; title: string }

const marksByDay = (rows: CityRow[]) => {
  const byDay = new Map<string, Mark[]>()
  for (const row of rows) {
    if (row.days.kind !== "single") continue
    const windows = windowsOf(row).join(" / ")
    for (const day of row.days.days) {
      const marks = byDay.get(day) ?? []
      if (marks.some((mark) => mark.system === row.system)) continue
      marks.push({
        system: row.system,
        title: `${row.city}, ${row.stream}: ${systemLabel(row.system)}, ${row.days.days.join(" ")}${windows ? `, ${windows}` : ""}`,
      })
      byDay.set(day, marks)
    }
  }
  return byDay
}

const head = () =>
  `<div data-head aria-hidden="true"><span></span>${DAYS.map(
    (day) => `<span data-day><span data-long>${day}</span><span data-short>${day[0]}</span></span>`,
  ).join("")}<span data-hours-head>Hours</span></div>`

const streamRow = (stream: string, rows: CityRow[]) => {
  const drawn = rows.filter(isDrawable)
  const left = rows.length - drawn.length
  const label = `<span data-stream>${e(STREAM_LABEL[stream])}</span>`
  // Nothing of this stream fits the grid: one bar says where it is instead.
  if (rows.length > 0 && drawn.length === 0)
    return `<div data-row data-rule>${label}<span data-rule-bar><span>in the table</span></span></div>`

  const marks = marksByDay(drawn)
  const cells = DAYS.map(
    (day) =>
      `<span data-cell>${(marks.get(day) ?? []).map((mark) => glyphSvg(mark.system, mark.title)).join("")}</span>`,
  ).join("")
  // Each window on its own line; a stream's two sampled streets can differ.
  const windows = [...new Set(drawn.flatMap(windowsOf))].sort()
  const hours = windows.length
    ? `<span data-hours>${windows.map((window) => `<span>${e(window)}</span>`).join("")}</span>`
    : ""
  const slim =
    left > 0
      ? `<span data-rule-bar data-slim><span>${left} more ${left === 1 ? "rule" : "rules"} in the table</span></span>`
      : ""
  return `<div data-row>${label}${cells}${hours}${slim}</div>`
}

const gridHtml = (rows: CityRow[], label: string) => {
  // With no row at all the grid is shown whole and empty, and says so.
  const streams = rows.length === 0 ? [...STREAMS] : STREAMS.filter((stream) => rows.some((row) => row.stream === stream))
  return `<div data-grid role="img" aria-label="${e(label)}">${head()}${streams
    .map((stream) =>
      streamRow(
        stream,
        rows.filter((row) => row.stream === stream),
      ),
    )
    .join("")}</div>`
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
          svg: gridHtml([], "An empty weekly grid of seven days by five waste streams: no city schedule has been added yet."),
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
    return {
      title: `${city} · as of ${asOfYears(own)}`,
      svg: gridHtml(
        own,
        `Weekly collection schedule for ${city}: ${drawn.map((row) => `${row.stream} on ${row.days.kind === "single" ? row.days.days.join(", ") : ""} by ${systemLabel(row.system).toLowerCase()}`).join("; ")}.${
          own.length > drawn.length ? ` Other rules are in the table.` : ""
        }`,
      ),
    }
  })

  // The key is said once, above the first grid: the systems drawn, a day with no
  // collection, and the hatched bar.
  const systems = [...new Set(rows.filter(isDrawable).map((row) => row.system))]
  const keys: ChartKey[] = [
    ...systems.map((system) => ({ label: systemLabel(system), glyph: system })),
    { label: "No collection", empty: true },
    { label: "A rule: in the table", hatch: true },
  ]

  return {
    id,
    width: "embed",
    headline: `${drawable.length} of ${cities.length} cities publish a fixed weekly pattern that fits a grid; the rest publish set-out windows, sectors or booking rules.`,
    plots: panels,
    keys,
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
