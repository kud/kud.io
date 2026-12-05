// A figure's render, read at build time. The clips and the stills are committed under
// public/dossiers/<dossier>/illustrations/<id>/ with a manifest.json (scripts/render-illustrations.mjs writes
// them, on a developer's machine: nothing renders on Vercel or in Actions). An illustration fence with no
// committed render fails the build, as an unknown chart does; so does one whose files are missing, misnamed or
// over their budget (delivery.ts).
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { FENCE_ID } from "../charts/index.ts"
import { SAFE_NAME, readSources } from "../data.ts"
import { resolveSources } from "../schema.ts"
import type { Callout } from "./callouts.ts"
import { figureProblems } from "./delivery.ts"
import { outputDir } from "./render-config.ts"

export type NoisePhase = "arrive" | "idle" | "wheel-wait" | "lift-tip" | "compact" | "leave"

export type Manifest = {
  id: string
  duration: number
  fps: number
  // The clip's variants in <source> order, each with the type string read from the file when it was encoded.
  clip: { width: number; height: number; variants: { file: string; type: string; bytes: number }[] }
  // The clip's first frame and the stills, by width in pixels.
  posters: Record<string, string>
  stills: { n: number; t: number; files: Record<string, string> }[]
  steps: [number, number][]
  stage: [number, number]
  meta: {
    title: string
    place: string
    key: { label: string; mark: "accent" | "accent-light" | "schematic" }[]
    timing: string
    sources: string[]
    noise?: { phase: NoisePhase; from: number; to: number }[]
  }
  captions: { n: number; title: string; body: string }[]
  callouts: { n: number; from: number | null; until?: number | null; items: Callout[] }[]
  labels?: { key: string; text: string; at: [number, number] | null }[]
  encode?: Record<string, unknown>
  backdrop: string
  sources: string[]
  hash: string
}

export type BuiltIllustration = {
  id: string
  manifest: Manifest
  // The pages the figure cites, resolved so each can be a link.
  sources: { id: string; name: string; url: string }[]
  // Where its files are served from.
  base: string
}

export const buildIllustration = async (fence: string): Promise<BuiltIllustration> => {
  const match = FENCE_ID.exec(fence.trim())
  if (!match) throw new Error(`illustration fence "${fence}" must read <dossier>/<illustration-id>`)
  const [, dossier, id] = match
  if (!SAFE_NAME.test(dossier) || !SAFE_NAME.test(id)) throw new Error(`unsafe illustration id: ${dossier}/${id}`)
  const dir = outputDir(dossier, id)
  let manifest: Manifest
  try {
    manifest = JSON.parse(await readFile(join(dir, "manifest.json"), "utf8"))
  } catch {
    throw new Error(`illustration "${dossier}/${id}" has no render in ${dir}: run \`npm run render:illustrations -- --only ${id}\``)
  }
  // A figure not yet rendered again through the delivery pipeline has no `encode` record: it is served as it
  // was (pending.ts names them, and the tests hold that list to account).
  const problems = manifest.encode ? figureProblems(dir, manifest) : []
  if (problems.length) throw new Error(`illustration "${dossier}/${id}" cannot be served: ${problems.join("; ")}. Run \`npm run render:illustrations -- --only ${id}\``)
  const ids = [...new Set(manifest.sources)]
  const pages = ids.length ? resolveSources(await readSources(dossier)) : {}
  const unknown = ids.filter((cited) => !pages[cited])
  if (unknown.length) throw new Error(`illustration "${dossier}/${id}" cites ${unknown.join(", ")}, which is not in sources.yml`)
  return {
    id: `${dossier}/${id}`,
    manifest,
    sources: ids.map((cited) => ({ id: cited, name: `${pages[cited].publisher}, ${pages[cited].title}`, url: pages[cited].url })),
    base: `/dossiers/${dossier}/illustrations/${id}`,
  }
}
