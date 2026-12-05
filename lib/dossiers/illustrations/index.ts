// A figure's render, read at build time. The clips and the stills are committed under
// public/dossiers/<dossier>/illustrations/<id>/ with a manifest.json (scripts/render-illustrations.mjs writes
// them, on a developer's machine: nothing renders on Vercel or in Actions). An illustration fence with no
// committed render fails the build, as an unknown chart does.
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { FENCE_ID } from "../charts/index.ts"
import { SAFE_NAME, readSources } from "../data.ts"
import { resolveSources } from "../schema.ts"
import type { Callout } from "./callouts.ts"
import { outputDir } from "./render-config.ts"

export type NoisePhase = "arrive" | "idle" | "wheel-wait" | "lift-tip" | "compact" | "leave"

export type Manifest = {
  id: string
  duration: number
  fps: number
  clip: { mp4: string; webm: string; width: number; height: number }
  stills: { n: number; t: number; src: number[] }[]
  steps: [number, number][]
  stage: [number, number]
  meta: {
    title: string
    place: string
    key: { label: string; mark: "accent" | "schematic" }[]
    timing: string
    sources: string[]
    noise?: { phase: NoisePhase; from: number; to: number }[]
  }
  captions: { n: number; title: string; body: string }[]
  callouts: { n: number; from: number | null; items: Callout[] }[]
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
