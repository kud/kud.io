import { defineDocs } from "fumadocs-mdx/macro"
import { loader } from "fumadocs-core/source"
import type { Root, Node, Folder } from "fumadocs-core/page-tree"
import type { Project } from "@/lib/projects"
import { surfaceParent } from "@/lib/monorepo"

// Per-project documentation is synced from each repo's markdown into
// content/projects/<slug>/... at build time; Fumadocs indexes it for the
// sidebar, table-of-contents, and search. `async: false` keeps a page's body
// and table of contents on `page.data`, which the pages read synchronously.
const docs = defineDocs({
  dir: "content/projects",
  docs: { async: false },
})

// Each repo's README, synced to content/readmes/<slug>.mdx, is rendered as the
// project's landing page (a nicer version of the README — the repo is the source
// of truth). Kept in its own collection so it stays out of the docs sidebar, the
// docs routes, and the docs search index.
const readmes = defineDocs({
  dir: "content/readmes",
  docs: { async: false },
})

// All per-project docs live under content/projects/<slug>/docs/**, so a single
// loader with baseUrl "/projects" maps them to /projects/<slug>/docs/** — the
// exact routes served by app/projects/[slug]/docs.
export const source = loader(docs.toFumadocsSource(), {
  baseUrl: "/projects",
})

// The readmes collection never appears in the docs sidebar, docs routes, or
// docs search — it exists purely to be rendered as the project landing page.
export const readmeSource = loader(readmes.toFumadocsSource(), {
  baseUrl: "/projects",
})

const isFolder = (node: Node): node is Folder => node.type === "folder"

const matchesDocs = (node: Node, prefix: string): boolean => {
  if (node.type === "page") {
    return node.url === prefix || node.url.startsWith(`${prefix}/`)
  }
  if (node.type === "folder") {
    return (
      (node.index ? matchesDocs(node.index, prefix) : false) ||
      node.children.some((child) => matchesDocs(child, prefix))
    )
  }
  return false
}

// Fumadocs builds one tree spanning every project; the sidebar for a single
// project is the subtree rooted at that project's docs folder.
export const getProjectDocsTree = (slug: string): Root => {
  const prefix = `/projects/${slug}/docs`

  const projectFolder = source.pageTree.children
    .filter(isFolder)
    .find((node) => matchesDocs(node, prefix))

  if (!projectFolder) return { name: slug, children: [] }

  const docsFolder =
    projectFolder.children
      .filter(isFolder)
      .find((node) => matchesDocs(node, prefix)) ?? projectFolder

  const children = [...docsFolder.children]
  if (docsFolder.index) children.unshift(docsFolder.index)

  return { name: docsFolder.name, children }
}

// The project's README, rendered as the landing page (a nicer version of the
// README). Sourced from the dedicated readmes collection so it works even when a
// repo also ships its own docs/index.mdx.
export const getProjectReadme = (slug: string) => readmeSource.getPage([slug])

// Whether the landing is a pitch distilled from the README — computed once at
// sync time (a repo ships its own docs index, docs/index.md or .mdx, or any
// authored .mdx doc) and stored in the landing's frontmatter, so the filter and
// the page read the same value. Falls back to the .mdx-only test for landings
// synced before the stored value existed.
export const projectHasDocs = (slug: string): boolean => {
  const stored = (
    getProjectReadme(slug)?.data as { hasDocs?: unknown } | undefined
  )?.hasDocs
  if (typeof stored === "boolean") return stored
  return projectHasExtraDocs(slug)
}

// True when a project ships authored docs — i.e. .mdx under docs/. A repo with no
// docs/ gets a generated README fallback (docs/index.md), which must NOT count, or
// the landing would link to a page that just re-shows the README. So we key off the
// .mdx extension: authored docs are .mdx, the README fallback is .md.
export const projectHasExtraDocs = (slug: string): boolean =>
  source
    .getPages()
    .some(
      (page) =>
        page.slugs[0] === slug &&
        page.slugs[1] === "docs" &&
        page.path.endsWith(".mdx"),
    )

// Where a project page sends readers for the documentation, or null when there
// is none worth linking. A surface of a monorepo (foxhop-cli, raycast-foxhop)
// without docs of its own shares the repo's. A curated list's README is the
// whole project, so it never links out to docs.
export const projectDocsHref = (project: Project): string | null => {
  if (project.readmeLanding) return null
  const slug = [project.readmeSlug, project.slug, surfaceParent(project.slug)]
    .filter((candidate): candidate is string => Boolean(candidate))
    .find(projectHasDocs)
  return slug ? `/projects/${slug}/docs` : null
}
