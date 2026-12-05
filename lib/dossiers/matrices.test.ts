import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { parse } from "yaml"
import { parseCsv, toCsv } from "./csv.ts"
import { figureHtml } from "./figure.ts"
import { buildChart } from "./charts/index.ts"
import { buildLeftBehind, headlineOf as leftHeadline } from "./charts/left-behind.ts"
import { buildLiftInterface, headlineOf as liftHeadline } from "./charts/lift-interface.ts"
import { matrixHtml, yearsOf } from "./charts/rule-matrix.ts"
import {
  LEFT_BEHIND_COLUMNS,
  LIFT_INTERFACE_COLUMNS,
  resolveSources,
  validateLeftBehind,
  validateLiftInterface,
  type SourcesFile,
} from "./schema.ts"

// SYNTHETIC input throughout, except the two tests at the end, which read the
// dossier's own shipped files.
const file: SourcesFile = {
  dossier: "waste-collection",
  sources: {},
  pages_accessed: "2026-12-04",
  pages: [
    { id: "AAA-01", publisher: "Pub A", url: "https://example.org/a", title: "Page A", date: "2025-01-01", licence: "n/a" },
    { id: "BBB-01", publisher: "Pub B", url: "https://example.org/b", title: "Page B", date: "2024-05-05", licence: "n/a" },
  ],
}
const pages = resolveSources(file)

const left = (over: Record<string, string> = {}) => ({
  city: "Town",
  system: "bins",
  set_out: "the evening before",
  taken_back: "before noon",
  who_puts_it_back: "the resident",
  stays_on_street: "the bin",
  source_id: "AAA-01",
  as_of: "2025",
  note: "none",
  ...over,
})

const lift = (over: Record<string, string> = {}) => ({
  city: "Town",
  interface: "comb",
  status: "named",
  covers: "two-wheel bins",
  source_id: "AAA-01",
  as_of: "2025",
  ...over,
})

describe("validateLeftBehind", () => {
  it("accepts a filled, sourced row", () => {
    assert.deepEqual(validateLeftBehind(LEFT_BEHIND_COLUMNS, [left()], pages), [])
  })

  it("fails an empty cell, an unknown source and a value outside the vocabulary", () => {
    assert.match(validateLeftBehind(LEFT_BEHIND_COLUMNS, [left({ taken_back: "" })], pages)[0], /taken_back is empty/)
    assert.match(validateLeftBehind(LEFT_BEHIND_COLUMNS, [left({ source_id: "AAA-99" })], pages)[0], /"AAA-99" is not in sources\.yml/)
    assert.match(validateLeftBehind(LEFT_BEHIND_COLUMNS, [left({ stays_on_street: "a skip" })], pages)[0], /not one of nothing, the bin, a container, a pit/)
  })

  it("keeps one row per place", () => {
    const problems = validateLeftBehind(LEFT_BEHIND_COLUMNS, [left(), left({ system: "sacks" })], pages)
    assert.match(problems[0], /Town appears twice/)
  })

  it("checks the dates against the sources", () => {
    assert.match(
      validateLeftBehind(LEFT_BEHIND_COLUMNS, [left({ source_id: "AAA-01|BBB-01", as_of: "2025|2024|2023" })], pages)[0],
      /3 dates for 2 sources/,
    )
  })

  it("fails a wrong header", () => {
    assert.match(validateLeftBehind(["city"], [], pages)[0], /header must be/)
  })
})

describe("validateLiftInterface", () => {
  it("accepts a named interface, two for one place, and a gap", () => {
    const rows = [lift(), lift({ interface: "trunnion" }), lift({ city: "Else", interface: "not published", status: "not published" })]
    assert.deepEqual(validateLiftInterface(LIFT_INTERFACE_COLUMNS, rows, pages), [])
  })

  it("ties the word 'not published' in the interface to the status", () => {
    assert.match(validateLiftInterface(LIFT_INTERFACE_COLUMNS, [lift({ status: "not published" })], pages)[0], /exactly when status/)
    assert.match(validateLiftInterface(LIFT_INTERFACE_COLUMNS, [lift({ interface: "not published" })], pages)[0], /exactly when status/)
  })

  it("rejects a place that is both a gap and named, a repeat and an unknown status", () => {
    const both = [lift(), lift({ interface: "not published", status: "not published" })]
    assert.match(validateLiftInterface(LIFT_INTERFACE_COLUMNS, both, pages).join("\n"), /both "not published" and named/)
    assert.match(validateLiftInterface(LIFT_INTERFACE_COLUMNS, [lift(), lift()], pages)[0], /lists "comb" twice/)
    assert.match(validateLiftInterface(LIFT_INTERFACE_COLUMNS, [lift({ status: "proved" })], pages)[0], /status "proved"/)
  })
})

describe("the text matrix", () => {
  const html = matrixHtml({
    label: "Test",
    columns: ["One", "Two"],
    rows: [
      {
        place: "Town",
        system: "bins",
        cells: [
          [{ text: "not published for the ordinary service" }],
          [{ text: "not applicable: no container" }, { text: "a rule", scope: "scope", ids: ["AAA-01", "BBB-01"] }],
        ],
      },
    ],
  })

  it("draws a gap as a hatched patch that says so, with what follows as its scope", () => {
    assert.match(html, /<div data-entry data-missing><span data-patch><span>not published<\/span><\/span><span data-scope>for the ordinary service<\/span>/)
  })

  it("does not carry the attribute that hatches a whole fleet-matrix cell", () => {
    assert.doesNotMatch(html, /data-gap/)
  })

  it("draws a rule that does not exist as plain words, never as a hatch", () => {
    assert.match(html, /<div data-entry data-na><span data-v data-quiet>not applicable<\/span><span data-scope>no container<\/span>/)
    assert.doesNotMatch(html.split("data-na")[1].split("</div>")[0], /data-patch/)
  })

  it("capitalises a rule, and lists a cell's source ids in it", () => {
    assert.match(html, /<span data-v>A rule<\/span><span data-scope>scope<\/span><span data-ids>AAA-01 · BBB-01<\/span>/)
  })

  it("names every column in each cell, for the phone's card layout", () => {
    assert.match(html, /data-col="One"/)
    assert.match(html, /data-col="Two"/)
    assert.match(html, /data-cols="2"/)
  })

  it("escapes what it is given", () => {
    const out = matrixHtml({ label: "x", columns: ["c"], rows: [{ place: "<b>", cells: [[{ text: "<i>" }]] }] })
    assert.doesNotMatch(out, /<b>|<i>/)
  })
})

describe("years", () => {
  it("reads the years the pages state, and says undated where none does", () => {
    assert.equal(yearsOf(["2025|2013-10"]), "2013–2025, by row")
    assert.equal(yearsOf(["2025", "2025-03"]), "2025")
    assert.equal(yearsOf(["undated (acc. 2026-12-04)"]), "undated")
  })
})

describe("left-behind", () => {
  const header = [...LEFT_BEHIND_COLUMNS]
  const table = (rows: Record<string, string>[]) => parseCsv(toCsv(header, rows))

  it("counts the one column with a fixed vocabulary in its headline", () => {
    const rows = [
      left({ city: "A", stays_on_street: "nothing" }),
      left({ city: "B", stays_on_street: "nothing" }),
      left({ city: "C" }),
      left({ city: "D", stays_on_street: "a pit" }),
    ]
    assert.equal(
      leftHeadline(rows),
      "In 2 of 4 places, nothing is left on the street once the truck has gone; elsewhere what stays is a bin (1) or a pit (1).",
    )
    assert.match(leftHeadline([left({ stays_on_street: "a container" })]), /^In none of 1 place does the street end up empty/)
    assert.match(leftHeadline([left({ stays_on_street: "nothing" })]), /^In all 1 place, nothing is left/)
  })

  it("builds one row per place with its sources and a key for the hatch", () => {
    const chart = buildLeftBehind({
      dossier: "waste-collection",
      table: table([left({ city: "A" }), left({ city: "B", taken_back: "not published for the ordinary service" })]),
      sources: file,
    })
    const html = figureHtml(chart)
    assert.equal(chart.table.rows.length, 2)
    assert.match(html, /data-chart="waste-collection\/left-behind"/)
    assert.match(html, /data-patch/)
    assert.match(html, /\/dossiers\/waste-collection\/data\/left-behind\.csv/)
    assert.deepEqual(chart.caption.source, [{ name: "Pub A, Page A", url: "https://example.org/a" }])
    assert.equal(chart.caption.year, "2025")
  })

  it("shows an empty state for a header-only file", () => {
    const chart = buildLeftBehind({ dossier: "waste-collection", table: table([]), sources: file })
    assert.match(chart.empty ?? "", /No row has been added/)
    assert.equal(chart.plots.length, 0)
  })
})

describe("lift-interface", () => {
  const header = [...LIFT_INTERFACE_COLUMNS]
  const table = (rows: Record<string, string>[]) => parseCsv(toCsv(header, rows))
  const rows = [
    lift({ city: "A" }),
    lift({ city: "A", interface: "trunnion", source_id: "BBB-01", as_of: "2024" }),
    lift({ city: "B", interface: "not published", status: "not published", covers: "no page names it" }),
    lift({ city: "C", interface: "EN 840", status: "specification", covers: "a contract" }),
    lift({ city: "D", interface: "not published", status: "not published", covers: "none" }),
  ]

  it("says how many places name an interface, and how many only in a specification", () => {
    assert.equal(
      liftHeadline(rows),
      "Two of four places name how their bins are lifted; the other two do not, and one of the two does so only in a contract specification.",
    )
    assert.equal(liftHeadline([lift()]), "The one place names how its bins are lifted.")
    assert.equal(
      liftHeadline([lift(), lift({ city: "B", interface: "not published", status: "not published" })]),
      "One of two places names how its bins are lifted; the other does not.",
    )
    assert.equal(
      liftHeadline([lift({ status: "specification" }), lift({ city: "B", interface: "not published", status: "not published" })]),
      "One of two places names how its bins are lifted; the other does not, and it does so only in a contract specification.",
    )
    assert.equal(liftHeadline([lift({ interface: "not published", status: "not published" })]), "None of one place names how its bins are lifted.")
  })

  it("groups a place's interfaces in one cell and puts the source id in it", () => {
    const html = figureHtml(buildLiftInterface({ dossier: "waste-collection", table: table(rows), sources: file }))
    const cell = html.split('data-city>A')[1].split("data-mrow")[0]
    assert.equal(cell.match(/data-entry/g)?.length, 2)
    assert.match(cell, /data-ids>AAA-01/)
    assert.match(cell, /data-ids>BBB-01/)
  })

  it("marks a specification as one, never as proof of service", () => {
    const html = figureHtml(buildLiftInterface({ dossier: "waste-collection", table: table(rows), sources: file }))
    assert.match(html, /contract specification, not proof of service: a contract/)
  })

  it("cites only the pages that name an interface in the source line", () => {
    const chart = buildLiftInterface({ dossier: "waste-collection", table: table(rows), sources: file })
    assert.deepEqual(chart.caption.source.map((s) => s.name), ["Pub A, Page A", "Pub B, Page B"])
  })
})

describe("the shipped matrices", () => {
  it("build from the dossier's own files, and each place is listed once", async () => {
    const left = await buildChart("waste-collection/left-behind")
    const lift = await buildChart("waste-collection/lift-interface")
    assert.equal(left.table.rows.length, 9)
    assert.equal(new Set(left.table.rows.map((row) => row[0])).size, 9)
    assert.match(left.headline, /^In 3 of 9 places, nothing is left on the street once the truck has gone; elsewhere what stays is /)
    assert.match(lift.headline, /^Five of nine places name how their bins are lifted; the other four do not, and one of the five does so only in a contract specification\.$/)
  })

  it("cite only pages that the mechanics file cites", () => {
    const mechanics = new Set(
      parseCsv(readFileSync("data/dossiers/waste-collection/mechanics.csv", "utf8")).rows.flatMap((row) => row.source_id.split("|")),
    )
    const sources = parse(readFileSync("data/dossiers/waste-collection/sources.yml", "utf8")) as SourcesFile
    assert.ok(Object.keys(resolveSources(sources)).length > 300)
    for (const name of ["left-behind.csv", "lift-interface.csv"])
      for (const row of parseCsv(readFileSync(`data/dossiers/waste-collection/${name}`, "utf8")).rows)
        for (const id of row.source_id.split("|")) assert.ok(mechanics.has(id), `${name}: ${id}`)
  })
})
