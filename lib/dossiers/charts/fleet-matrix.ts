// What each city publishes about its fleet: cities as rows, four columns (fleet
// size, electric count or share, main fuel, crew per truck), and in each cell
// either the figure with its year or a hatched "not published". It is NOT a
// comparison chart: cities define a "fleet" differently (Paris counts small
// utility vans, Taipei counts street sweepers, Barcelona's contract bundles
// cleaning with collection), so every cell carries its own scope and nothing is
// ranked, summed or put on a shared scale. A gap is a gap in the sources, never
// an estimate. Taipei's fleet-size series is the one place a trend is drawn:
// five published years, as a small sparkline in its cell.
//
// Driven by fleet.csv, which holds every published figure and gap. Which row
// answers which column is chosen here, by the row's exact item text; a row that
// is renamed or removed fails the build rather than going blank.
import { readCsv, readSources } from "../data.ts"
import { sourceIdsOf } from "../city-fields.ts"
import { resolveSources, type SourcesFile } from "../schema.ts"
import type { CsvTable } from "../csv.ts"
import { escapeXml as e } from "./dom.ts"
import type { ChartFigure } from "./types.ts"

export const COLUMNS = ["size", "electric", "fuel", "crew"] as const
type Column = (typeof COLUMNS)[number]

export const COLUMN_LABEL: Record<Column, string> = {
  size: "Fleet size",
  electric: "Electric",
  fuel: "Main fuel",
  crew: "Crew per truck",
}

type Pick = {
  // The row's exact item text in fleet.csv, and its as_of when the item repeats.
  item: string
  asOf?: string
  // What the figure covers, in a line: the cell never claims more than this.
  scope?: string
  // The fuel, as a word, written before the row's own figure ("Natural gas,
  // 100%"); or, with display, instead of any number (a fuel the row's note
  // names without counting it).
  fuel?: string
  display?: string
  // The year-by-year rows of the same item, drawn as a sparkline.
  series?: boolean
  // Sources beyond the row's own, when the row's note cites one.
  alsoCites?: string[]
}

// One entry per city and column. A cell with no entry is "not published" with
// no row behind it; an entry that points at a gap row cites what was searched.
export const MATRIX: Record<string, Partial<Record<Column, Pick>>> = {
  "Paris (citywide)": {
    size: { item: "Collection vehicles, all", scope: "all collection vehicles, small utility vans included" },
    electric: { item: "Of which electric", scope: "of the 511 bennes for household, recycling and glass" },
    fuel: { item: "Collection trucks running on natural gas", fuel: "Natural gas", scope: "of the collection trucks" },
    crew: { item: "Operating agents per crew, residual", scope: "residual round; 2 on a glass round" },
  },
  "London - Westminster": {
    size: { item: "Refuse truck fleet to be replaced over time", scope: "refuse trucks" },
    electric: { item: "New zero-emission (electric) refuse trucks", scope: "new trucks, of the 80" },
    fuel: { item: "Current drivetrain split" },
    crew: { item: "Crew size" },
  },
  "London - Tower Hamlets": {
    size: { item: "Fleet size" },
    electric: { item: "Drivetrain" },
    fuel: { item: "Drivetrain" },
    crew: { item: "Crew size" },
  },
  Taipei: {
    size: {
      item: "Special environmental vehicles, total (by-type series)",
      asOf: "2025",
      series: true,
      scope: "all special environmental vehicles, sweepers and washers included",
    },
    electric: { item: "Diesel and electric split" },
    fuel: { item: "Diesel and electric split" },
    crew: { item: "Crew per truck" },
  },
  Barcelona: {
    size: { item: "Collection vehicles", scope: "collection only, as printed (the wording is ambiguous)" },
    electric: { item: "Collection fleet share, electric", scope: "of the collection fleet" },
    fuel: { item: "Collection fleet share, natural gas", fuel: "Natural gas", scope: "of the collection fleet" },
    crew: { item: "Crew per truck" },
  },
  Stockholm: {
    size: { item: "Household collection trucks, count" },
    electric: { item: "Fully electric household collection trucks, Kungsholmen", scope: "one district, Kungsholmen" },
    fuel: {
      item: "Fully electric household collection trucks, Kungsholmen",
      display: "Biogas",
      scope: "the other trucks in Kungsholmen; no count or share",
    },
    crew: { item: "Crew per truck" },
  },
  Amsterdam: {
    size: { item: "Municipal collection trucks, count" },
    electric: { item: "Municipal collection trucks, drivetrain split" },
    fuel: { item: "Municipal collection trucks, drivetrain split" },
    crew: { item: "Crew per vehicle" },
  },
  "New York City": {
    size: { item: "Collection trucks", asOf: "2023", scope: "collection trucks" },
    electric: {
      item: "Light and medium duty units that are electric plug-in",
      scope: "light and medium duty units only; the heavy-duty split is not published",
    },
    fuel: {
      item: "Light and medium duty units that are electric plug-in",
      display: "Renewable diesel",
      scope: "all City trucks, as the note states",
      alsoCites: ["NYC-50"],
    },
    crew: { item: "Workers per automated side loader", scope: "automated side loader (pilot); the standard crew is not published" },
  },
  "Sao Paulo": {
    size: { item: "Vehicles, common-waste collection", scope: "common-waste collection" },
    crew: { item: "Crew per compactor team", scope: "one driver, three collectors" },
  },
}

type Row = Record<string, string>

const yearOf = (asOf: string) => /^(\d{4})/.exec(asOf)?.[1]

const SINGULAR: Record<string, string> = { people: "person" }
const unitText = (unit: string, value: number) =>
  value === 1 ? (SINGULAR[unit] ?? unit.replace(/s$/, "")) : unit

const figureText = (row: Row) => {
  const number = Number(row.value)
  const shown = Number.isFinite(number) ? number.toLocaleString("en-GB") : row.value
  return row.unit === "%" ? `${shown}%` : `${shown} ${unitText(row.unit, number)}`
}

export type Cell =
  | {
      kind: "value"
      text: string
      year?: string
      scope: string
      ids: string[]
      series?: { year: string; value: number }[]
      note: string
    }
  | { kind: "gap"; note: string; ids: string[] }

const find = (rows: Row[], city: string, pick: Pick) => {
  const hits = rows.filter(
    (row) =>
      row.city === city &&
      row.item === pick.item &&
      (pick.asOf === undefined || yearOf(row.as_of) === pick.asOf),
  )
  if (hits.length === 0) throw new Error(`fleet-matrix: no fleet.csv row "${pick.item}" for ${city}`)
  if (hits.length > 1) throw new Error(`fleet-matrix: "${pick.item}" for ${city} is ambiguous; add asOf`)
  return hits[0]
}

export const cellOf = (rows: Row[], city: string, pick?: Pick): Cell => {
  if (!pick) return { kind: "gap", note: "not published (in the sources read)", ids: [] }
  const row = find(rows, city, pick)
  const ids = [...sourceIdsOf(row.source_id), ...(pick.alsoCites ?? [])]
  if (row.value === "") return { kind: "gap", note: row.note, ids }
  const series = pick.series
    ? rows
        .filter((other) => other.city === city && other.item === pick.item && /^\d{4}$/.test(other.as_of))
        .map((other) => ({ year: other.as_of, value: Number(other.value) }))
        .sort((a, b) => a.year.localeCompare(b.year))
    : undefined
  return {
    kind: "value",
    text: pick.display ?? (pick.fuel ? `${pick.fuel}, ${figureText(row)}` : figureText(row)),
    year: yearOf(row.as_of),
    scope: pick.scope ?? "",
    ids,
    series: series && series.length >= 3 ? series : undefined,
    note: row.note,
  }
}

// Five published years as a line with a mark on each: the marks are shapes, the
// last one filled, and the title spells every value, so it needs no colour.
const sparkline = (series: { year: string; value: number }[], city: string) => {
  const [w, h, pad] = [84, 26, 4]
  const values = series.map((point) => point.value)
  const [lo, hi] = [Math.min(...values), Math.max(...values)]
  const x = (i: number) => pad + (i * (w - 2 * pad)) / (series.length - 1)
  const y = (v: number) => (hi === lo ? h / 2 : h - pad - ((v - lo) * (h - 2 * pad)) / (hi - lo))
  const label = `${city} fleet size, ${series[0].year} to ${series[series.length - 1].year}: ${series.map((point) => `${point.value} in ${point.year}`).join(", ")}`
  const marks = series
    .map(
      (point, i) =>
        `<circle cx="${x(i).toFixed(1)}" cy="${y(point.value).toFixed(1)}" r="2.4" ${i === series.length - 1 ? 'fill="currentColor"' : 'fill="var(--bg)"'} stroke="currentColor" stroke-width="1.2"/>`,
    )
    .join("")
  return `<svg data-spark viewBox="0 0 ${w} ${h}" role="img" aria-label="${e(label)}"><title>${e(label)}</title><polyline points="${series.map((point, i) => `${x(i).toFixed(1)},${y(point.value).toFixed(1)}`).join(" ")}" fill="none" stroke="currentColor" stroke-width="1.2"/>${marks}</svg><span data-years>${series[0].year}–${series[series.length - 1].year}</span>`
}

const cellHtml = (cell: Cell, column: Column, city: string) => {
  const label = COLUMN_LABEL[column]
  if (cell.kind === "gap")
    return `<div data-mcell data-gap data-col="${e(label)}"><span data-v>not published</span></div>`
  return `<div data-mcell data-col="${e(label)}"><span data-v>${e(cell.text)}</span>${
    cell.year ? `<span data-y>${cell.year}</span>` : ""
  }${cell.scope ? `<span data-scope>${e(cell.scope)}</span>` : ""}${
    cell.series ? `<span data-series>${sparkline(cell.series, city)}</span>` : ""
  }</div>`
}

const TABLE_COLUMNS = ["City", "Column", "Figure", "Scope", "Year", "Sources"]

export const buildFleetMatrix = ({
  dossier,
  table,
  sources,
}: {
  dossier: string
  table: CsvTable
  sources: SourcesFile
}): ChartFigure => {
  const id = `${dossier}/fleet-matrix`
  const csv = { href: `/dossiers/${dossier}/data/fleet.csv`, filename: "fleet.csv" }
  const all = resolveSources(sources)

  if (table.rows.length === 0)
    return {
      id,
      width: "embed",
      headline: "What each city publishes about its fleet: no figure has been added yet.",
      empty: "No fleet figure has been added to fleet.csv yet.",
      plots: [],
      keys: [],
      caption: { source: [], year: "not yet loaded", unit: "as published" },
      table: { columns: TABLE_COLUMNS, rows: [] },
      csv,
    }

  const cities = Object.keys(MATRIX)
  const cells = cities.map((city) => ({
    city,
    cells: COLUMNS.map((column) => ({ column, cell: cellOf(table.rows, city, MATRIX[city][column]) })),
  }))
  const published = (column: Column) =>
    cells.filter((row) => row.cells.find((entry) => entry.column === column)?.cell.kind === "value").length

  const display = (city: string) => city
  const html = `<div data-matrix role="group" aria-label="Fleet figures each city publishes, by column"><div data-mhead aria-hidden="true"><span>City</span>${COLUMNS.map((column) => `<span>${COLUMN_LABEL[column]}</span>`).join("")}</div>${cells
    .map(
      (row) =>
        `<div data-mrow><p data-city>${e(display(row.city))}</p>${row.cells.map(({ column, cell }) => cellHtml(cell, column, row.city)).join("")}</div>`,
    )
    .join("")}</div>`

  const rows = cells.flatMap((row) =>
    row.cells.flatMap(({ column, cell }) => {
      const line = [
        row.city,
        COLUMN_LABEL[column],
        cell.kind === "value" ? cell.text : "not published",
        cell.kind === "value" ? cell.scope || "—" : cell.note || "—",
        cell.kind === "value" ? (cell.year ?? "undated") : "—",
        cell.ids.join("; ") || "—",
      ]
      const earlier =
        cell.kind === "value" && cell.series
          ? cell.series.slice(0, -1).map((point) => [
              row.city,
              `${COLUMN_LABEL[column]}, earlier year`,
              `${point.value.toLocaleString("en-GB")} vehicles`,
              cell.scope,
              point.year,
              cell.ids.join("; "),
            ])
          : []
      return [line, ...earlier]
    }),
  )

  const usedIds = [...new Set(cells.flatMap((row) => row.cells.flatMap(({ cell }) => cell.ids)))]
  const years = cells.flatMap((row) =>
    row.cells.flatMap(({ cell }) => (cell.kind === "value" && cell.year ? [Number(cell.year)] : [])),
  )

  return {
    id,
    width: "embed",
    headline: `Of ${cities.length} cities, ${published("size")} publish a fleet size, ${published("electric")} an electric count or share, ${published("fuel")} a main fuel and ${published("crew")} a crew size per truck.`,
    plots: [{ svg: html }],
    keys: [{ label: "Not published: a gap in the sources, never an estimate", hatch: true }],
    caption: {
      source: usedIds
        .filter((idOf) => all[idOf])
        .map((idOf) => ({ name: `${all[idOf].publisher}, ${all[idOf].title}`, url: all[idOf].url })),
      year: years.length ? `${Math.min(...years)}–${Math.max(...years)}, by cell` : "not yet loaded",
      unit: "as published, each in its own unit and scope",
      note: "Not a comparison: every city defines its own fleet, so read each cell with its scope.",
    },
    table: { columns: TABLE_COLUMNS, rows },
    csv,
  }
}

export const fleetMatrix = async (dossier: string) =>
  buildFleetMatrix({
    dossier,
    table: await readCsv(dossier, "fleet.csv"),
    sources: await readSources(dossier),
  })
