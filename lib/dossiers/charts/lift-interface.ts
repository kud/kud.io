// Which places name how their bins are lifted at all: one column, "the interface
// the place names" (comb, trunnion, hook, Kinshofer, bar-lock), each entry with
// its source id, or a hatched "not published". It is the honest home for a gap
// that is itself a finding: the dimensions of a comb, a trunnion or a lug are in
// standards that sit behind a paywall, and no city page prints them. A 2007
// contract specification is marked as one, never as proof of service.
import { readCsv, readSources } from "../data.ts"
import type { SourcesFile } from "../schema.ts"
import type { CsvTable } from "../csv.ts"
import { idsOf, matrixHtml, sourcesOf, yearsOf, type Entry, type MatrixRow } from "./rule-matrix.ts"
import type { ChartFigure } from "./types.ts"

const COLUMN = "Interface named by the place"
const TABLE_COLUMNS = ["Place", "Interface", "Status", "Covers", "Sources", "As of"]

const NUMBERS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"]
const spell = (n: number) => NUMBERS[n] ?? String(n)
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export const headlineOf = (rows: Record<string, string>[]) => {
  const places = [...new Set(rows.map((row) => row.city))]
  const named = places.filter((place) => rows.some((row) => row.city === place && row.status !== "not published"))
  const onlySpec = named.filter((place) =>
    rows.filter((row) => row.city === place && row.status !== "not published").every((row) => row.status === "specification"),
  )
  const silent = places.length - named.length
  const total = `${spell(places.length)} ${places.length === 1 ? "place" : "places"}`
  if (named.length === 0) return `None of ${total} names how its bins are lifted.`
  if (silent === 0)
    return places.length === 1 ? "The one place names how its bins are lifted." : `All ${total} name how their bins are lifted.`
  const base =
    named.length === 1
      ? `One of ${total} names how its bins are lifted`
      : `${capital(spell(named.length))} of ${total} name how their bins are lifted`
  const rest = silent === 1 ? "the other does not" : `the other ${spell(silent)} do not`
  const spec =
    onlySpec.length === 0
      ? ""
      : named.length === 1
        ? ", and it does so only in a contract specification"
        : onlySpec.length === 1
          ? `, and one of the ${spell(named.length)} does so only in a contract specification`
          : `, and ${spell(onlySpec.length)} of the ${spell(named.length)} do so only in a contract specification`
  return `${base}; ${rest}${spec}.`
}

export const buildLiftInterface = ({
  dossier,
  table,
  sources,
}: {
  dossier: string
  table: CsvTable
  sources: SourcesFile
}): ChartFigure => {
  const id = `${dossier}/lift-interface`
  const csv = { href: `/dossiers/${dossier}/data/lift-interface.csv`, filename: "lift-interface.csv" }

  if (table.rows.length === 0)
    return {
      id,
      width: "embed",
      headline: "Which places name their lift interface: none has been added yet.",
      empty: "No row has been added to lift-interface.csv yet.",
      plots: [],
      keys: [],
      caption: { source: [], year: "not yet loaded", unit: "as published" },
      table: { columns: TABLE_COLUMNS, rows: [] },
      csv,
    }

  const places = [...new Set(table.rows.map((row) => row.city))]
  const rows: MatrixRow[] = places.map((place) => ({
    place,
    cells: [
      table.rows
        .filter((row) => row.city === place)
        .map(
          (row): Entry =>
            row.status === "not published"
              ? { text: "not published", scope: row.covers }
              : {
                  text: row.interface,
                  scope:
                    row.status === "specification"
                      ? `contract specification, not proof of service: ${row.covers}`
                      : row.covers,
                  // Only the page that names the interface: a row of gaps lists what
                  // was searched in the table, not in the cell.
                  ids: idsOf(row.source_id),
                },
        ),
    ],
  }))

  return {
    id,
    width: "embed",
    headline: headlineOf(table.rows),
    plots: [{ svg: matrixHtml({ label: "The lift interface each place names", columns: [COLUMN], rows }) }],
    keys: [{ label: "Not published: the pages read do not say, and nothing is estimated", hatch: true }],
    caption: {
      source: sourcesOf(
        table.rows.filter((row) => row.status !== "not published").flatMap((row) => idsOf(row.source_id)),
        sources,
      ),
      year: yearsOf(table.rows.filter((row) => row.status !== "not published").map((row) => row.as_of)),
      unit: "as published",
      note: "The comb, trunnion and lug dimensions sit in standards behind a paywall; no place prints them.",
    },
    table: {
      columns: TABLE_COLUMNS,
      rows: table.rows.map((row) => [
        row.city,
        row.interface,
        row.status,
        row.covers,
        idsOf(row.source_id).join("; "),
        row.as_of.split("|").join("; "),
      ]),
    },
    csv,
  }
}

export const liftInterface = async (dossier: string) =>
  buildLiftInterface({
    dossier,
    table: await readCsv(dossier, "lift-interface.csv"),
    sources: await readSources(dossier),
  })
