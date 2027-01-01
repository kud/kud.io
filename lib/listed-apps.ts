import { readdirSync } from "node:fs"
import { join } from "node:path"
import type { Project } from "@/lib/projects"
import { appDisplayName, getApp, isProduct, productUrl } from "@/lib/app"

// A tile with no public repository behind it: the Project shape minus the
// source. `href` is the live address the tile opens, set only when the app has
// no kud.io page of its own.
export type ListedProject = Omit<Project, "repoUrl"> & { href?: string }

// Live apps whose source is not public. They cannot be tagged on GitHub, so
// each is marked by hand with `listed: true` in its own
// content/projects/<slug>/app.json, the single source for its name, summary,
// icon and address (the sync keeps every listed slug). Nothing here names or
// links a repository. A listed product (one with `beansontoast`) gets a kud.io
// page like any product, and its tile opens that page; any other listed app's
// tile opens its `launchUrl`.
const readListed = () => {
  let slugs: string[]
  try {
    slugs = readdirSync(join(process.cwd(), "content", "projects"), {
      withFileTypes: true,
    })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort()
  } catch {
    return []
  }
  return slugs
    .map((slug) => ({ slug, app: getApp(slug) }))
    .filter(({ app }) => app.listed === true)
}

const isProd = process.env.NODE_ENV === "production"
let listedAppsCache: ListedProject[] | null = null
let listedRecordsCache: Project[] | null = null

export const getListedApps = (): ListedProject[] => {
  if (isProd && listedAppsCache) return listedAppsCache
  const result = readListed().map(({ slug, app }) => {
    const url = productUrl(app) ?? app.launchUrl ?? ""
    return {
      slug,
      name: appDisplayName(slug, app),
      description: app.summary ?? "",
      category: isProduct(app) ? "product" : "app",
      ecosystem: null,
      readmeLanding: false,
      tags: [],
      icon: app.icon,
      accent: app.accent,
      topics: [],
      homepage: url,
      href: isProduct(app) ? undefined : url,
      stars: 0,
      language: null,
      license: null,
      pushedAt: "",
      createdAt: null,
      isPrivate: true,
    }
  })
  if (isProd) listedAppsCache = result
  return result
}

// The listed apps that have a kud.io page, as the page reads a project. The
// repo URL is left empty and `isPrivate` set, so the page renders no source
// link, release, licence or dates (it has no GitHub record to take them from).
export const getListedRecords = (): Project[] => {
  if (isProd && listedRecordsCache) return listedRecordsCache
  const result = getListedApps()
    .filter((app) => app.href === undefined)
    .map((app) => ({ ...app, repoUrl: "" }))
  if (isProd) listedRecordsCache = result
  return result
}
