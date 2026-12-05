// Fetches one dossier dataset and records where it came from. Run by hand,
// never in the build:
//
//   node scripts/fetch-dataset.js waste-collection wb-what-a-waste-3
//   node scripts/fetch-dataset.js waste-collection wb-what-a-waste-3 --dry-run
//
// It reads the source's fetch recipe from data/dossiers/<dossier>/sources.yml,
// downloads the raw payload to <dossier>/raw/<source>.json, writes the tidy CSV
// the recipe names, and fills the source's retrieved date, sha256 and raw path.
// A source only becomes status: retrieved once the tidy CSV has passed the same
// validators `npm test` runs, so a bad download cannot leave a half-trusted file.
//
// Nothing here invents a figure: if the host cannot be reached it says so and
// writes nothing. Network access to the World Bank is needed (the sandbox this
// was written in blocks it, so the first real run is still to do).
import { createHash } from "node:crypto"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { parseDocument } from "yaml"
import { toCsv } from "../lib/dossiers/csv.ts"
import { SAFE_NAME } from "../lib/dossiers/data.ts"
import { WORLD_COLUMNS, isIso3, validateWorld } from "../lib/dossiers/schema.ts"
import { latestPerCountry, toWorldRows } from "./lib/wb-indicator.js"

const ROOT = "data/dossiers"
const API = "https://api.worldbank.org/v2/country/all/indicator"

const fail = (message) => {
  console.error(`fetch-dataset: ${message}`)
  process.exit(1)
}

const getJson = async (url) => {
  let res
  try {
    res = await fetch(url, { headers: { accept: "application/json" } })
  } catch (error) {
    fail(`cannot reach ${new URL(url).host}: ${error.cause?.message ?? error.message}`)
  }
  if (!res.ok) fail(`${new URL(url).host} answered ${res.status}`)
  return res.text()
}

// The Indicators API pages its answer; every page is kept in the raw file so the
// recorded hash covers exactly what the CSV was built from.
const fetchIndicator = async (indicator) => {
  const pages = []
  for (let page = 1, total = 1; page <= total; page += 1) {
    const text = await getJson(`${API}/${encodeURIComponent(indicator)}?format=json&per_page=1000&page=${page}`)
    const parsed = JSON.parse(text)
    if (!Array.isArray(parsed) || !parsed[0]) fail(`unexpected payload for ${indicator}: ${text.slice(0, 120)}`)
    total = parsed[0].pages ?? 1
    pages.push(parsed)
  }
  return pages
}

const main = async () => {
  const [dossier, sourceId, ...flags] = process.argv.slice(2)
  if (!dossier || !sourceId) fail("usage: fetch-dataset.js <dossier> <source-id> [--dry-run]")
  if (!SAFE_NAME.test(dossier)) fail(`unsafe dossier name ${dossier}`)
  const dry = flags.includes("--dry-run")

  const file = join(ROOT, dossier, "sources.yml")
  const doc = parseDocument(await readFile(file, "utf8"))
  const source = doc.getIn(["sources", sourceId])?.toJSON()
  if (!source) fail(`${sourceId} is not in ${file}`)
  const recipe = source.fetch
  if (recipe?.kind !== "wb-indicator-api") fail(`${sourceId} has no wb-indicator-api recipe`)
  if (!SAFE_NAME.test(recipe.output ?? "")) fail(`${sourceId} has no safe fetch.output file name`)
  if (!recipe.indicator)
    fail(
      `${sourceId} names no indicator yet. Confirm the indicator code on ${source.url}, put it in sources.yml (fetch.indicator), and run again.`,
    )

  const pages = await fetchIndicator(recipe.indicator)
  const raw = JSON.stringify(pages)
  const sha256 = createHash("sha256").update(raw).digest("hex")
  const rows = toWorldRows(latestPerCountry(pages, isIso3), sourceId)

  // Validate against the source as it will be recorded, before anything is written.
  const problems = validateWorld(WORLD_COLUMNS, rows, {
    [sourceId]: { ...source, status: "retrieved", retrieved: "x", sha256 },
  })
  if (problems.length) fail(`the download does not pass validation:\n  ${problems.slice(0, 10).join("\n  ")}`)

  console.log(`${rows.length} countries, sha256 ${sha256.slice(0, 12)}…`)
  if (dry) return console.log("dry run: nothing written")

  const rawPath = `raw/${sourceId}.json`
  await mkdir(join(ROOT, dossier, "raw"), { recursive: true })
  await writeFile(join(ROOT, dossier, rawPath), raw)
  await writeFile(join(ROOT, dossier, recipe.output), toCsv(WORLD_COLUMNS, rows))

  const set = (key, value) => doc.setIn(["sources", sourceId, key], value)
  set("retrieved", new Date().toISOString().slice(0, 10))
  set("sha256", sha256)
  set("raw", rawPath)
  set("status", "retrieved")
  await writeFile(file, String(doc))
  console.log(`wrote ${recipe.output}, ${rawPath} and updated ${file}. Check the licence line before committing.`)
}

await main()
