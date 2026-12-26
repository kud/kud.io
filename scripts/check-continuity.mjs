#!/usr/bin/env node
// Runs the continuity check (lib/dossiers/illustrations/continuity.ts) over the scenes, with no render:
//
//   node scripts/check-continuity.mjs [--only <id>] [--dossier waste-collection] [--quiet]
//
// Prints each incident and a count per kind for every figure; exits 1 if any figure has one.
import { readdir } from "node:fs/promises"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { KINDS, checkFigure, sentence, tally } from "../lib/dossiers/illustrations/continuity.ts"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i === -1 ? fallback : process.argv[i + 1] }
const dossier = arg("dossier", "waste-collection"), only = arg("only")
const ids = (await readdir(join(ROOT, "illustrations", dossier), { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name).filter((id) => !only || id === only)
let failed = 0
for (const id of ids) {
  const incidents = await checkFigure(ROOT, dossier, id)
  const counts = tally(incidents)
  console.log(`${id}: ${incidents.length ? `${incidents.length} incidents` : "passes"}  (${KINDS.map((k) => `${k} ${counts[k]}`).join(", ")})`)
  if (!process.argv.includes("--quiet")) for (const n of incidents) console.log(`  ${sentence(n)}`)
  if (incidents.length) failed++
}
process.exit(failed ? 1 : 0)
