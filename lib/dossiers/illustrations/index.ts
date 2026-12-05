import { readSources } from "../data.ts"
import { FENCE_ID } from "../charts/index.ts"
import { resolveSources } from "../schema.ts"
import type { ChartSource } from "../charts/types.ts"
import { PLACEHOLDERS } from "./placeholders.ts"
import type { Illustration } from "./types.ts"

// A fence names an illustration as <dossier>/<id>. A drawn one is registered
// here by that same id; until then its placeholder stands in. An id with no
// entry fails the build, as an unknown chart does.
export const ILLUSTRATIONS: Record<string, Illustration> = { ...PLACEHOLDERS }

const SOURCE_ID = /\b[A-Z]{3}-\d{2}\b/g

export type BuiltIllustration = {
  id: string
  illustration: Illustration
  // The pages the source line cites, resolved so each can be a link.
  sources: (ChartSource & { id: string })[]
}

// Every source id an illustration names must be a page in sources.yml: a label
// that traces to nothing is the one thing the figure may not carry.
export const buildIllustration = async (fence: string): Promise<BuiltIllustration> => {
  const match = FENCE_ID.exec(fence.trim())
  if (!match) throw new Error(`illustration fence "${fence}" must read <dossier>/<illustration-id>`)
  const id = `${match[1]}/${match[2]}`
  const illustration = ILLUSTRATIONS[id]
  if (!illustration)
    throw new Error(`illustration "${id}" is unknown (known: ${Object.keys(ILLUSTRATIONS).join(", ")})`)
  const ids = [...new Set(illustration.source.match(SOURCE_ID) ?? [])]
  if (ids.length === 0) return { id, illustration, sources: [] }
  const pages = resolveSources(await readSources(match[1]))
  const unknown = ids.filter((cited) => !pages[cited])
  if (unknown.length) throw new Error(`illustration "${id}" cites ${unknown.join(", ")}, which is not in sources.yml`)
  return {
    id,
    illustration,
    sources: ids.map((cited) => ({
      id: cited,
      name: `${pages[cited].publisher}, ${pages[cited].title}`,
      url: pages[cited].url,
    })),
  }
}
