// Reads a dossier's data from data/dossiers/<slug>/ at build time: the tidy
// CSVs, and sources.yml, which says where every figure came from. Server only.
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { parse } from "yaml"
import { parseCsv, type CsvTable } from "./csv.ts"
import type { SourcesFile } from "./schema.ts"

export const DATA_ROOT = "data/dossiers"

// A dossier slug and a data file name are interpolated into a path, so both are
// held to the shape the data actually has: nothing that can climb out of it.
export const SAFE_NAME = /^[a-z0-9][a-z0-9._-]*$/

export const dataPath = (dossier: string, file: string) => {
  if (!SAFE_NAME.test(dossier) || !SAFE_NAME.test(file))
    throw new Error(`unsafe dossier data path: ${dossier}/${file}`)
  return join(DATA_ROOT, dossier, file)
}

export const readCsv = async (
  dossier: string,
  file: string,
): Promise<CsvTable> => parseCsv(await readFile(dataPath(dossier, file), "utf8"))

export const readCsvText = (dossier: string, file: string) =>
  readFile(dataPath(dossier, file), "utf8")

export const readSources = async (dossier: string): Promise<SourcesFile> =>
  parse(await readFile(dataPath(dossier, "sources.yml"), "utf8")) as SourcesFile
