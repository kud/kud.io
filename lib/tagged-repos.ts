// Which repos the site shows, decided so that a bad answer from GitHub can never
// take most of the project pages down with it.
//
// The live search is the source. The sync commits what it last found as
// content/projects/repos.json, and that saved list stands in when the search is
// refused, stalls, answers nonsense, or comes back implausibly short. With no
// saved list to stand in, this throws: a failed build leaves the last good site
// up, a published one without its pages does not.
//
// Shared with scripts/sync-content.js. Relative imports with their extension,
// so `node` can load it directly.

import { fetchWithRetry, type RetryOptions } from "./fetch-retry.ts"
import { readAllSearchPages } from "./paginate-search.ts"

export type Repo = {
  name: string
  description: string | null
  topics?: string[]
  html_url: string
  homepage: string | null
  stargazers_count: number
  language: string | null
  license: { spdx_id: string | null } | null
  archived?: boolean
  private?: boolean
  pushed_at: string
  created_at: string
}

const isRepo = (value: unknown): value is Repo => {
  const repo = value as Partial<Repo> | null
  return (
    typeof repo?.name === "string" &&
    typeof repo.html_url === "string" &&
    typeof repo.pushed_at === "string"
  )
}

// How many saved repos may be missing from a new list before it reads as a bad
// answer. The sync saves the list every hour, so an honest gap is what was
// untagged, archived or renamed since then: a handful, not a tenth of the site.
export const allowedRemovals = (savedCount: number) =>
  Math.max(3, Math.floor(savedCount / 10))

export const missingRepos = (found: Repo[], saved: Repo[]): string[] => {
  const names = new Set(found.map((repo) => repo.name))
  return saved.map((repo) => repo.name).filter((name) => !names.has(name))
}

export const isImplausiblyShort = (found: Repo[], saved: Repo[]) =>
  missingRepos(found, saved).length > allowedRemovals(saved.length)

// The file is an object keyed by repo name: the docs loader reads every JSON
// under content/projects as page metadata, and an array fails the build there.
// Anything but repos counts as no saved list.
export const parseSavedRepos = (json: string): Repo[] => {
  try {
    const data: unknown = JSON.parse(json)
    if (typeof data !== "object" || data === null || Array.isArray(data)) return []
    const repos = Object.entries(data).map(([name, repo]) => ({ name, ...repo }))
    return repos.every(isRepo) ? repos : []
  } catch {
    return []
  }
}

// Stars and push dates move all day. An entry whose other fields are unchanged
// is kept as saved, so the file (and the commit it makes) changes only when a
// repo does. Private repos are left out: this file is public.
const steady = (repo: Repo) =>
  JSON.stringify({ ...repo, stargazers_count: 0, pushed_at: "" })

export const reposToSave = (found: Repo[], saved: Repo[]): Repo[] => {
  const before = new Map(saved.map((repo) => [repo.name, repo]))
  return found
    .filter((repo) => !repo.private)
    .map((repo) => {
      const next: Repo = {
        name: repo.name,
        description: repo.description,
        topics: repo.topics ?? [],
        html_url: repo.html_url,
        homepage: repo.homepage,
        stargazers_count: repo.stargazers_count,
        language: repo.language,
        license: repo.license ? { spdx_id: repo.license.spdx_id } : null,
        pushed_at: repo.pushed_at,
        created_at: repo.created_at,
      }
      const previous = before.get(repo.name)
      return previous && steady(previous) === steady(next) ? previous : next
    })
    .sort((a, b) => (a.name < b.name ? -1 : 1))
}

// One repo per line, so a diff reads as a list of repos.
export const serialiseRepos = (repos: Repo[]) =>
  `{\n${repos
    .map(({ name, ...repo }) => `  ${JSON.stringify(name)}: ${JSON.stringify(repo)}`)
    .join(",\n")}\n}\n`

const SEARCH_PER_PAGE = 100

// Less patient than fetchWithRetry's defaults: several pages of one render ask
// in turn, and Next allows a page 60 seconds.
const PATIENCE: RetryOptions = { attempts: 3, timeoutMs: 8000, maxWaitMs: 5000 }

const searchRepos = async (
  query: string,
  headers: HeadersInit,
  options: RetryOptions,
): Promise<Repo[]> => {
  const found = await readAllSearchPages<unknown>(
    (page) =>
      fetchWithRetry(
        `https://api.github.com/search/repositories?q=${query}&sort=updated&per_page=${SEARCH_PER_PAGE}&page=${page}`,
        { headers, next: { revalidate: false } } as RequestInit,
        { ...PATIENCE, ...options },
      ),
    SEARCH_PER_PAGE,
  )
  if (!found) throw new Error("the search failed or was incomplete")
  if (found.length === 0) throw new Error("the search found nothing")
  if (!found.every(isRepo)) throw new Error("the search did not return repos")
  return found
}

// After a failure the saved list is served for this long without asking again,
// or a stalled GitHub would cost every page of the build a timeout.
const RETRY_AFTER_MS = 5 * 60_000

export const createRepoSource = ({
  query,
  headers,
  readSaved,
  options = {},
  now = Date.now,
}: {
  query: string
  headers: () => HeadersInit
  readSaved: () => Repo[]
  options?: RetryOptions
  now?: () => number
}) => {
  let failure: { reason: string; at: number } | null = null

  const fromSaved = (saved: Repo[], reason: string) => {
    // The order the search asks for: latest push first.
    if (saved.length > 0)
      return saved.toSorted((a, b) => (a.pushed_at < b.pushed_at ? 1 : -1))
    throw new Error(
      `No project list: ${reason}, and content/projects/repos.json holds none to fall back on`,
    )
  }

  return async (): Promise<Repo[]> => {
    const saved = readSaved()
    if (failure && now() - failure.at < RETRY_AFTER_MS)
      return fromSaved(saved, failure.reason)
    try {
      const found = await searchRepos(query, headers(), options)
      if (isImplausiblyShort(found, saved))
        throw new Error(
          `the search is missing ${missingRepos(found, saved).length} of ${saved.length} saved repos`,
        )
      failure = null
      return found
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      failure = { reason, at: now() }
      console.warn(
        `projects-unavailable: ${reason}; ${saved.length} saved repos stand in`,
      )
      return fromSaved(saved, reason)
    }
  }
}
