// How the bin is left: one row per place, four columns (the rule for setting it
// out, the rule for taking it back, who does it, and what stays on the street).
// Not a ranking and not a score: each cell is the rule as the city words it, or
// a hatched "not published". The headline counts the one column that has a fixed
// vocabulary, so it can never claim more than the file holds.
import { readCsv, readSources } from "../data.ts"
import { STAYS, type SourcesFile } from "../schema.ts"
import type { CsvTable } from "../csv.ts"
import { idsOf, matrixHtml, sourcesOf, yearsOf, type MatrixRow } from "./rule-matrix.ts"
import type { ChartFigure } from "./types.ts"

export const COLUMNS = ["Set out", "Taken back", "Who puts it back", "What stays on the street"] as const

const TABLE_COLUMNS = ["Place", "System", ...COLUMNS, "Sources", "As of", "Note"]

export const headlineOf = (rows: Record<string, string>[]) => {
  const count = (kind: string) => rows.filter((row) => row.stays_on_street === kind).length
  const nothing = count("nothing")
  const left = STAYS.filter((kind) => kind !== "nothing")
    .map((kind) => [kind, count(kind)] as const)
    .filter(([, n]) => n > 0)
    .map(([kind, n]) => `${kind === "the bin" ? "a bin" : kind} (${n})`)
  const list =
    left.length <= 1 ? left.join("") : `${left.slice(0, -1).join(", ")} or ${left[left.length - 1]}`
  const places = rows.length === 1 ? "1 place" : `${rows.length} places`
  return nothing === 0
    ? `In none of ${places} does the street end up empty: what stays is ${list}.`
    : left.length === 0
      ? `In all ${places}, nothing is left on the street once the truck has gone.`
      : `In ${nothing} of ${places}, nothing is left on the street once the truck has gone; elsewhere what stays is ${list}.`
}

export const buildLeftBehind = ({
  dossier,
  table,
  sources,
}: {
  dossier: string
  table: CsvTable
  sources: SourcesFile
}): ChartFigure => {
  const id = `${dossier}/left-behind`
  const csv = { href: `/dossiers/${dossier}/data/left-behind.csv`, filename: "left-behind.csv" }

  if (table.rows.length === 0)
    return {
      id,
      width: "embed",
      headline: "How the bin is left: no place has been added yet.",
      empty: "No row has been added to left-behind.csv yet.",
      plots: [],
      keys: [],
      caption: { source: [], year: "not yet loaded", unit: "as published" },
      table: { columns: TABLE_COLUMNS, rows: [] },
      csv,
    }

  const rows: MatrixRow[] = table.rows.map((row) => ({
    place: row.city,
    system: row.system,
    cells: [row.set_out, row.taken_back, row.who_puts_it_back, row.stays_on_street].map((text) => [{ text }]),
  }))

  return {
    id,
    width: "embed",
    headline: headlineOf(table.rows),
    plots: [{ svg: matrixHtml({ label: "How each place leaves the bin, by rule", columns: [...COLUMNS], rows }) }],
    keys: [{ label: "Not published: the pages read do not say, and nothing is estimated", hatch: true }],
    caption: {
      source: sourcesOf(table.rows.flatMap((row) => idsOf(row.source_id)), sources),
      year: yearsOf(table.rows.map((row) => row.as_of)),
      unit: "rules as published, one household system per place",
      note: "Other systems in the same place are in the data table.",
    },
    table: {
      columns: TABLE_COLUMNS,
      rows: table.rows.map((row) => [
        row.city,
        row.system,
        row.set_out,
        row.taken_back,
        row.who_puts_it_back,
        row.stays_on_street,
        idsOf(row.source_id).join("; "),
        row.as_of.split("|").join("; "),
        row.note,
      ]),
    },
    csv,
  }
}

export const leftBehind = async (dossier: string) =>
  buildLeftBehind({
    dossier,
    table: await readCsv(dossier, "left-behind.csv"),
    sources: await readSources(dossier),
  })
