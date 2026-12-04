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
import { parseCsv } from "../../lib/dossiers/csv.ts"
import {
  validateCities,
  validateCoverage,
  validateFleet,
  resolveSources,
  validateSources,
  validateWorld,
  type SourcesFile,
} from "../../lib/dossiers/schema.ts"

const ROOT = "data/dossiers"
const slugs = (await readdir(ROOT, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)

const VALIDATORS = {
  "waste-per-capita.csv": validateWorld,
  "collection-coverage.csv": validateCoverage,
  "cities.csv": validateCities,
  "fleet.csv": validateFleet,
} as const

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
        const table = parseCsv(await readFile(join(ROOT, slug, file), "utf8"))
        const validate = VALIDATORS[file as keyof typeof VALIDATORS]
        assert.deepEqual(validate(table.header, table.rows, resolveSources(sources)), [])
      })
    }
  })
}
