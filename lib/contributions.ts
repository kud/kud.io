import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { ghHeaders } from "@/lib/projects"
import {
  raycastContribution,
  repoContribution,
  type RaycastContribution,
  type RaycastEntry,
  type RepoContribution,
  type RepoEntry,
} from "@/lib/contribution-lookups"

// Where I've contributed beyond my own projects, shown at the end of /projects:
//  - Raycast extensions where I'm a contributor (not the author) in the
//    raycast/extensions monorepo — rendered store-style (icon, downloads,
//    commands, Install), enriched live from the Raycast store API.
//  - External GitHub repos I've upstreamed work to — with a live merged-PR count.
// Curated in content/contributions.json; counts/metadata fetched at build, by
// lib/contribution-lookups.ts.

export type Contribution = RaycastContribution | RepoContribution

type ContributionsFile = {
  user: string
  raycast: RaycastEntry[]
  repos: RepoEntry[]
}

const readConfig = async (): Promise<ContributionsFile> => {
  try {
    const raw = await readFile(
      join(process.cwd(), "content", "contributions.json"),
      "utf8",
    )
    return JSON.parse(raw) as ContributionsFile
  } catch {
    return { user: "kud", raycast: [], repos: [] }
  }
}

// Curated order is preserved (Raycast extensions first, then repos) so the list
// reads editorially rather than by a single metric.
export const getContributions = async (): Promise<Contribution[]> => {
  const { user, raycast, repos } = await readConfig()
  const [raycastItems, repoItems] = await Promise.all([
    Promise.all(raycast.map((entry) => raycastContribution(entry))),
    Promise.all(
      repos.map((entry) => repoContribution(user, entry, ghHeaders())),
    ),
  ])
  return [...raycastItems.filter((item) => item !== null), ...repoItems]
}
