// The live half of lib/contributions.ts: what the Raycast store and GitHub say
// about each curated entry. A lookup that is refused, stalls or answers nonsense
// costs its own figures and never the build: an external repo keeps its row from
// content/contributions.json, a Raycast extension (which has nothing to show
// without the store) loses it until the next build.
//
// Relative import with its extension, so `node --test` can load it directly.

import { fetchWithRetry, type RetryOptions } from "./fetch-retry.ts"

export type RaycastContribution = {
  kind: "raycast"
  title: string
  description: string | null
  icon: string | null
  downloads: number
  commands: number
  storeUrl: string
  installUrl: string
}

export type RepoContribution = {
  kind: "repo"
  repo: string
  label: string
  note: string
  description: string | null
  ownerAvatar: string | null
  mergedPrs: number
  stars: number
  url: string
}

export type RaycastEntry = { owner: string; slug: string }
export type RepoEntry = {
  repo: string
  label?: string
  note?: string
  // A local icon, for a project whose owner avatar is a person, not its logo.
  icon?: string
}

type Json = Record<string, unknown>

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value)
const object = (value: unknown): Json => (isObject(value) ? value : {})
const text = (value: unknown) =>
  typeof value === "string" && value ? value : null
const count = (value: unknown) => (typeof value === "number" ? value : 0)

const lookUp = async (
  url: string,
  headers: HeadersInit | undefined,
  options: RetryOptions,
): Promise<Json | null> => {
  try {
    const res = await fetchWithRetry(
      url,
      { headers, next: { revalidate: false } } as RequestInit,
      { attempts: 3, timeoutMs: 8000, maxWaitMs: 5000, ...options },
    )
    if (!res.ok) throw new Error(String(res.status))
    const data: unknown = await res.json()
    if (!isObject(data)) throw new Error("not a JSON object")
    return data
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    console.warn(`contribution-unavailable: ${url} (${reason})`)
    return null
  }
}

export const raycastContribution = async (
  entry: RaycastEntry,
  options: RetryOptions = {},
): Promise<RaycastContribution | null> => {
  const meta = await lookUp(
    `https://backend.raycast.com/api/v1/extensions/${entry.owner}/${entry.slug}`,
    undefined,
    options,
  )
  const title = text(meta?.title)
  if (!meta || meta.errors || !title) return null
  const icons = object(meta.icons)
  const storeUrl =
    text(meta.store_url) ??
    `https://www.raycast.com/${entry.owner}/${entry.slug}`
  return {
    kind: "raycast",
    title,
    description: text(meta.description),
    icon: text(icons.dark) ?? text(icons.light),
    downloads: count(meta.download_count),
    commands: Array.isArray(meta.commands) ? meta.commands.length : 0,
    storeUrl,
    // The Raycast deep link the store "Install" button uses.
    installUrl: `${storeUrl.replace("https://www.raycast.com/", "raycast://extensions/")}?source=webstore`,
  }
}

export const repoContribution = async (
  user: string,
  entry: RepoEntry,
  headers?: HeadersInit,
  options: RetryOptions = {},
): Promise<RepoContribution> => {
  const query = `author:${user} type:pr is:merged repo:${entry.repo}`
  const [search, meta] = await Promise.all([
    lookUp(
      `https://api.github.com/search/issues?q=${encodeURIComponent(query)}&per_page=1`,
      headers,
      options,
    ),
    lookUp(`https://api.github.com/repos/${entry.repo}`, headers, options),
  ])
  const [, name] = entry.repo.split("/")
  return {
    kind: "repo",
    repo: entry.repo,
    label: entry.label ?? name,
    note: entry.note ?? "",
    description: text(meta?.description),
    ownerAvatar: entry.icon ?? text(object(meta?.owner).avatar_url),
    // Zero reads as unknown: the row leaves the figure out.
    mergedPrs: count(search?.total_count),
    stars: count(meta?.stargazers_count),
    url: text(meta?.html_url) ?? `https://github.com/${entry.repo}`,
  }
}
