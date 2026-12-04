// The weekly clock: for each city a grid of seven days by waste stream, with a
// mark on every day something is collected. The mark's SHAPE says which system
// does it (bin, bag, drop-off, underground, pneumatic, door to door, informal),
// so no meaning rests on colour. Driven by cities.csv; with no rows it shows an
// honest empty grid and says so.
import * as Plot from "@observablehq/plot"
import { readCsv, readSources } from "../data.ts"
import { DAYS, STREAMS, SYSTEMS, parseDays, type SourcesFile } from "../schema.ts"
import type { CsvTable } from "../csv.ts"
import { finishSvg, newDocument } from "./dom.ts"
import type { ChartFigure } from "./types.ts"

export const SYSTEM_LABEL: Record<string, string> = {
  kerbside_bin: "Kerbside bin",
  kerbside_bag: "Kerbside bag",
  drop_off: "Drop-off point",
  underground: "Underground container",
  pneumatic: "Pneumatic tube",
  door_to_door: "Door to door",
  informal: "Informal collectors",
}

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

const STREAM_LABEL: Record<string, string> = {
  residual: "Residual",
  recycling: "Recycling",
  food: "Food",
  glass: "Glass",
  bulky: "Bulky",
}

type Entry = {
  city: string
  iso3: string
  stream: string
  system: string
  days: string[]
  window: string
  perWeek: number
  asOf: string
}

const STYLE = {
  background: "transparent",
  color: "inherit",
  fontFamily: "var(--mono)",
  fontSize: "11px",
  overflow: "visible",
}

const gridPlot = (entries: Entry[], label: string) => {
  const marks = entries.flatMap((entry) =>
    entry.days.map((day) => ({ ...entry, day })),
  )
  const svg = Plot.plot({
    document: newDocument(),
    width: 780,
    height: 5 * 34 + 30,
    marginTop: 26,
    marginBottom: 4,
    marginLeft: 70,
    marginRight: 150,
    style: STYLE,
    x: {
      domain: [...DAYS, "Hours"],
      axis: "top",
      label: null,
      tickSize: 0,
      padding: 0.15,
    },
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
      Plot.dot(marks, {
        x: "day",
        y: "stream",
        symbol: "system",
        r: 7,
        fill: "currentColor",
        stroke: "var(--bg)",
        strokeWidth: 1,
        title: (d: Entry & { day: string }) =>
          `${d.city}, ${d.stream}: ${SYSTEM_LABEL[d.system]}, ${d.days.join(" ")}${d.window ? `, ${d.window.replace("-", "–")}` : ""}`,
      }),
      // The hours column also carries a service with no fixed day, which has
      // nothing to put on the grid.
      Plot.text(
        entries.filter((entry) => entry.window || entry.days.length === 0),
        {
          x: () => "Hours",
          y: "stream",
          text: (entry: Entry) =>
            [entry.window.replace("-", "–"), entry.days.length ? "" : "no fixed day"]
              .filter(Boolean)
              .join(" "),
          fill: "currentColor",
        },
      ),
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
  const entries: Entry[] = table.rows.map((row) => ({
    city: row.city,
    iso3: row.country_iso3,
    stream: row.stream,
    system: row.system,
    days: parseDays(row.days),
    window: row.time_window,
    perWeek: Number(row.frequency_per_week),
    asOf: row.as_of,
  }))
  const cities = [...new Set(entries.map((entry) => entry.city))]
  const hasData = entries.length > 0

  const sourceIds = [...new Set(table.rows.map((row) => row.source_id))]
  const cited = sourceIds.map((key) => sources.sources[key]).filter(Boolean)

  const csv = { href: `/dossiers/${dossier}/data/cities.csv`, filename: "cities.csv" }
  const columns = ["City", "Stream", "System", "Days", "Time window", "Per week", "As of", "Source"]

  if (!hasData)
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
      table: { columns, rows: [] },
      csv,
    }

  const sourceName = (key: string) => {
    const source = sources.sources[key]
    return source ? `${source.publisher}, ${source.title}` : key
  }
  const asOfs = entries.map((entry) => entry.asOf).sort()

  // The residual stream is the one every household has, so it carries the
  // headline: how often the bin goes out, city by city.
  const residual = cities
    .map((city) => ({
      city,
      perWeek: entries
        .filter((entry) => entry.city === city && entry.stream === "residual")
        .reduce((sum, entry) => sum + entry.perWeek, 0),
    }))
    .filter((entry) => entry.perWeek > 0)
  const times = (n: number) => (n < 1 ? "once a fortnight" : `${n} a week`)

  return {
    id,
    width: "embed",
    headline: residual.length
      ? `Residual waste is collected ${residual.map((entry) => `${times(entry.perWeek)} in ${entry.city}`).join(", ")}.`
      : `Collection schedules for ${cities.length} ${cities.length === 1 ? "city" : "cities"}, stream by stream.`,
    plots: [
      ...cities.map((city) => {
        const own = entries.filter((entry) => entry.city === city)
        return {
          title: `${city} · as of ${own.map((entry) => entry.asOf).sort().at(-1)}`,
          svg: gridPlot(
            own,
            `Weekly collection schedule for ${city}: ${own.map((entry) => `${entry.stream} on ${entry.days.join(", ") || "no fixed day"} by ${SYSTEM_LABEL[entry.system].toLowerCase()}`).join("; ")}.`,
          ),
        }
      }),
      { svg: keyPlot([...new Set(entries.map((entry) => entry.system))]) },
    ],
    keys: [],
    caption: {
      source: [...new Set(cited)].map((source) => ({ name: `${source.publisher}, ${source.title}`, url: source.url })),
      year: asOfs[0] === asOfs.at(-1) ? asOfs[0].slice(0, 4) : `${asOfs[0].slice(0, 4)}–${asOfs.at(-1)!.slice(0, 4)}`,
      unit: "collections per week",
    },
    table: {
      columns,
      rows: table.rows.map((row) => [
        row.city,
        STREAM_LABEL[row.stream] ?? row.stream,
        SYSTEM_LABEL[row.system] ?? row.system,
        parseDays(row.days).join(", ") || "—",
        row.time_window ? row.time_window.replace("-", "–") : "—",
        row.frequency_per_week,
        row.as_of,
        sourceName(row.source_id),
      ]),
    },
    csv,
  }
}

export const scheduleStrip = async (dossier: string) =>
  buildScheduleStrip({
    dossier,
    table: await readCsv(dossier, "cities.csv"),
    sources: await readSources(dossier),
  })
