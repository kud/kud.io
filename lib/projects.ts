import { readFileSync } from "node:fs"
import { join } from "node:path"
import { getRaycastProjects } from "@/lib/raycast"
import { enrichWebextProjects } from "@/lib/webext"
import { applyMonorepos } from "@/lib/monorepo"
import { getApp } from "@/lib/app"
import { isAppCategory } from "@/lib/categories"
import { getListedRecords } from "@/lib/listed-apps"
import { fetchWithRetry } from "@/lib/fetch-retry"
import { createRepoSource, parseSavedRepos, type Repo } from "@/lib/tagged-repos"

const OWNER = "kud"
const TOPIC = "kud-site"

export type Project = {
  slug: string
  name: string
  description: string | null
  category: string
  // Cross-cutting product family (`kud-site-eco-<name>`) — orthogonal to
  // category. A project belongs to at most one ecosystem (e.g. "qobuz" unites
  // the qobuz lib, CLI, and MCP server); null for standalone projects.
  ecosystem: string | null
  // A synthesised monorepo surface (e.g. foxhop-cli) borrows the parent repo's
  // README for its landing; absent for ordinary projects, which use their own.
  readmeSlug?: string
  readmeLanding: boolean
  tags: string[]
  icon?: string | null
  // The icon draws its own tile (lib/icons isTiledIcon), so it bleeds to the
  // edge of its rounded plate instead of sitting padded on it.
  iconTiled?: boolean
  // Decorative accent (hex) for the app-launcher tiles, overlaid from app.json
  // for `kud-site-app` projects. Absent for every other category.
  accent?: string | null
  topics: string[]
  repoUrl: string
  homepage: string | null
  stars: number
  language: string | null
  license: string | null
  pushedAt: string
  // When the repo was created on GitHub: the "Started" date on a product record.
  createdAt: string | null
  // Raycast extensions only: links to the Raycast store + the raycast:// install
  // deep link, and a download count shown in place of stars (they have no GitHub
  // repo of their own).
  storeUrl?: string | null
  installUrl?: string | null
  downloads?: number | null
  // Firefox add-ons (`kud-site-webext`) only: the live "average daily users"
  // figure from AMO, shown in place of stars/installs.
  users?: number | null
  // Private repos may still appear on the site as products, but are never
  // named or linked by their repo anywhere a visitor could follow it.
  isPrivate?: boolean
}

// Reserved `kud-site-*` topics that are NOT categories: behaviour flags and the
// `kud-site-tag-*` content tags. The category detector must skip these.
const README_TOPIC = `${TOPIC}-readme`
const TAG_PREFIX = `${TOPIC}-tag-`
const ECO_PREFIX = `${TOPIC}-eco-`
const isCategoryTopic = (topic: string) =>
  topic.startsWith(`${TOPIC}-`) &&
  topic !== README_TOPIC &&
  !topic.startsWith(TAG_PREFIX) &&
  !topic.startsWith(ECO_PREFIX)

// Content tags come from `kud-site-tag-<tag>` topics — what a project is FOR
// (ai, productivity…), orthogonal to its language.
const tagsFromTopics = (topics: string[]): string[] =>
  topics
    .filter((topic) => topic.startsWith(TAG_PREFIX))
    .map((topic) => topic.slice(TAG_PREFIX.length))

// The product family from a `kud-site-eco-<name>` topic. Orthogonal to category:
// a repo keeps its own category (CLI, MCP…) and optionally joins one ecosystem.
const ecoFromTopics = (topics: string[]): string | null => {
  const topic = topics.find((item) => item.startsWith(ECO_PREFIX))
  return topic ? topic.slice(ECO_PREFIX.length) : null
}

export const ghHeaders = (): HeadersInit => {
  const token = process.env.GITHUB_TOKEN
  return {
    Accept: "application/vnd.github+json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

// The category lives on the repo as a `kud-site-<category>` topic, so the
// showcase grouping is driven entirely from GitHub — no slug rules to maintain.
const categoryFromTopics = (topics: string[]): string => {
  const tag = topics.find(isCategoryTopic)
  return tag ? tag.slice(TOPIC.length + 1) : "cli"
}

// Repo descriptions often lead with an emoji — charming on GitHub, noisy in the
// project grid. Strip a leading emoji cluster so the cards read cleanly; the repo
// keeps its emoji untouched.
const stripLeadingEmoji = (text: string | null): string | null =>
  text?.replace(
    /^\p{Extended_Pictographic}[\p{Extended_Pictographic}\p{Emoji_Component}]*\s*/u,
    "",
  ) ?? null

const toProject = (repo: Repo): Project => ({
  slug: repo.name,
  // Display name defaults to the repo slug; any project may override it with a
  // `name` in content/projects/<slug>/app.json (e.g. "foxhop" → "Fox Hop").
  name: getApp(repo.name).name ?? repo.name,
  description: stripLeadingEmoji(repo.description),
  category: categoryFromTopics(repo.topics ?? []),
  ecosystem: ecoFromTopics(repo.topics ?? []),
  // `kud-site-readme`: the README is the whole product (curated lists) — render
  // it on the landing and skip the docs route.
  readmeLanding: (repo.topics ?? []).includes(README_TOPIC),
  tags: tagsFromTopics(repo.topics ?? []),
  topics: (repo.topics ?? []).filter(
    (topic) => topic !== TOPIC && !topic.startsWith(`${TOPIC}-`),
  ),
  repoUrl: repo.html_url,
  homepage: repo.homepage,
  stars: repo.stargazers_count,
  language: repo.language,
  license:
    repo.license?.spdx_id && repo.license.spdx_id !== "NOASSERTION"
      ? repo.license.spdx_id
      : null,
  pushedAt: repo.pushed_at,
  createdAt: repo.created_at,
  isPrivate: repo.private ?? false,
})

// Written by scripts/sync-content.js. No file reads as no saved list, which the
// source below turns into a failed build only if GitHub fails too.
const readSavedRepos = (): Repo[] => {
  try {
    return parseSavedRepos(
      readFileSync(
        join(process.cwd(), "content", "projects", "repos.json"),
        "utf8",
      ),
    )
  } catch {
    return []
  }
}

const getTaggedRepos = createRepoSource({
  query: `user:${OWNER}+topic:${TOPIC}+archived:false`,
  headers: ghHeaders,
  readSaved: readSavedRepos,
})

// An app whose record says `"listed": false` stays off the list until it is
// filled in; every other category passes.
const isListedApp = (project: Project): boolean =>
  !isAppCategory(project.category) || getApp(project.slug).listed !== false

const isProd = process.env.NODE_ENV === "production"
let projectsPromise: Promise<Project[]> | null = null
let projectsBySlugPromise: Promise<Map<string, Project>> | null = null

const loadProjects = async (): Promise<Project[]> => {
  const repos = await getTaggedRepos()
  // Raycast extensions come from content/raycast.json: no GitHub repo to tag.
  const raycast = getRaycastProjects()
  // Firefox add-ons need a live AMO lookup (listing URL + user count) layered on
  // top of their GitHub metadata; every other category passes through untouched.
  const items = await enrichWebextProjects(
    repos.map(toProject).filter(isListedApp),
  )
  // Expand monorepos into their per-surface cards + stamp shared ecosystems.
  // Runs last, so it can see both repo cards and synthesised Raycast cards.
  return applyMonorepos([...items, ...raycast])
}

export const getProjects = async (): Promise<Project[]> => {
  if (!isProd) return loadProjects()
  if (!projectsPromise) {
    projectsPromise = loadProjects().catch((error) => {
      projectsPromise = null
      projectsBySlugPromise = null
      throw error
    })
  }
  return projectsPromise
}

const getProjectsBySlug = async (): Promise<Map<string, Project>> => {
  if (!isProd) {
    const list = await getProjects()
    return new Map(list.map((project) => [project.slug, project]))
  }
  if (!projectsBySlugPromise) {
    projectsBySlugPromise = getProjects()
      .then((list) => new Map(list.map((project) => [project.slug, project])))
      .catch((error) => {
        projectsBySlugPromise = null
        throw error
      })
  }
  return projectsBySlugPromise
}

export const getProject = async (slug: string): Promise<Project | null> => {
  // Reuse the cached topic search so 100+ landings and docs pages don't each hit the API.
  const found = (await getProjectsBySlug()).get(slug)
  if (found) return found
  // A listed app with a record has a page but no public repo to ask about.
  const listed = getListedRecords().find((project) => project.slug === slug)
  if (listed) return listed

  // Only a slug the list above does not hold gets here, so GitHub failing to
  // answer costs that one page, never the build.
  const res = await fetchWithRetry(`https://api.github.com/repos/${OWNER}/${slug}`, {
    headers: ghHeaders(),
    next: { revalidate: false },
  }).catch(() => null)
  if (!res?.ok) return null
  const repo = (await res.json()) as Repo
  // Only catalogue repos get a page: a public repo without the topic (one that
  // is just a link elsewhere, like referrals) must 404, not render a landing.
  if (repo.archived || !repo.topics?.includes(TOPIC)) return null
  return toProject(repo)
}
