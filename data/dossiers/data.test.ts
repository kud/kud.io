// The build's gate on the figures themselves: every dossier's data is checked
// here, so an unsourced, mistyped or out-of-range figure fails `npm test`
// before it can reach a page. A header-only CSV is valid (the dossier shows an
// empty state); a row is valid only with a source that has been retrieved.
import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFile, readdir } from "node:fs/promises"
import { join } from "node:path"
import { parse } from "yaml"
import { fieldCounts, parseCsv } from "../../lib/dossiers/csv.ts"
import {
  validateCities,
  validateCoverage,
  validateFleet,
  validateMechanics,
  resolveMechanicsSources,
  resolveSources,
  validateSources,
  validateWorld,
  type SourcesFile,
} from "../../lib/dossiers/schema.ts"

const ROOT = "data/dossiers"
const slugs = (await readdir(ROOT, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)

type Validator = (
  header: readonly string[],
  rows: Record<string, string>[],
  sources: ReturnType<typeof resolveSources>,
  file: SourcesFile,
) => string[]

// mechanics.csv cites its own list of pages, with ids that mean something else
// in the other files, so it is checked against that list and no other.
const VALIDATORS: Record<string, Validator> = {
  "waste-per-capita.csv": validateWorld,
  "collection-coverage.csv": validateCoverage,
  "cities.csv": validateCities,
  "fleet.csv": validateFleet,
  "mechanics.csv": (header, rows, _sources, file) =>
    validateMechanics(header, rows, resolveMechanicsSources(file)),
}

for (const slug of slugs) {
  describe(`dossier ${slug}`, async () => {
    const sources = parse(await readFile(join(ROOT, slug, "sources.yml"), "utf8")) as SourcesFile

    it("has a well-formed sources.yml for the right dossier", () => {
      assert.equal(sources.dossier, slug)
      assert.deepEqual(validateSources(sources), [])
    })

    it("matches each retrieved source to its raw download by sha256", async () => {
      for (const [id, source] of Object.entries(resolveSources(sources))) {
        if (source.status !== "retrieved" || !source.raw) continue
        const bytes = await readFile(join(ROOT, slug, source.raw))
        assert.equal(createHash("sha256").update(bytes).digest("hex"), source.sha256, `${id}: ${source.raw} does not match its sha256`)
      }
    })

    const csvs = (await readdir(join(ROOT, slug))).filter((file) => file.endsWith(".csv"))

    it("has a validator for every CSV, so none ships unchecked", () => {
      for (const file of csvs) assert.ok(file in VALIDATORS, `${file} has no validator`)
    })

    for (const file of csvs) {
      it(`${file} is valid and fully sourced`, async () => {
        const text = await readFile(join(ROOT, slug, file), "utf8")
        const table = parseCsv(text)
        // parseCsv pads a short row and drops a long one's extra cells, so a
        // stray unquoted comma would shift a cell unseen: count the raw fields.
        const wide = fieldCounts(text).flatMap((count, i) => (count === table.header.length ? [] : [`record ${i + 1} has ${count} fields, the header has ${table.header.length}`]))
        assert.deepEqual(wide, [])
        const validate = VALIDATORS[file]
        assert.deepEqual(validate(table.header, table.rows, resolveSources(sources), sources), [])
      })
    }
  })
}
