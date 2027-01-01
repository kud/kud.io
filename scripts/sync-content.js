// Pulls documentation from every repo tagged `kud-site` into
// content/projects/<slug>/ and content/readmes/<slug>.md. A repo's docs/*.mdx
// becomes the multi-page docs site (/projects/<slug>/docs); the README is
// rendered as the project's landing page (/projects/<slug>) — a nicer version of
// the README, with the repo as the single source of truth. When a repo ships no
// docs/index, its README also serves as the fallback docs page. Runs by hand
// (`npm run sync`) and from the refresh-project-content workflow, never during
// `npm run build`, and never fails on one repo's error.
import {
  mkdir,
  readdir,
  readFile,
  rm,
  unlink,
  writeFile,
} from "node:fs/promises"
import { dirname, join } from "node:path"
import ora from "ora"
import { ICON, OWNER, TOPIC } from "./lib/kud-site.js"
import {
  LANDING_WORD_BUDGET,
  countWords,
  filterLanding,
} from "./lib/landing-filter.js"
import { prepareDoc } from "./lib/doc-file.js"
import {
  latestSemverTag,
  packageFact,
  reusableDate,
  sortFacts,
  surfacePathsByRepo,
} from "./lib/repo-facts.js"
import {
  isImplausiblyShort,
  missingRepos,
  parseSavedRepos,
  reposToSave,
  serialiseRepos,
} from "../lib/tagged-repos.ts"

const CONTENT_DIR = "content/projects"
const README_DIR = "content/readmes"
const LANDINGS_DIR = "content/landings"

// Raycast extensions don't live in kud-owned repos — they're subdirectories of
// the raycast/extensions monorepo, so there's no GitHub topic to detect them by.
// Instead we curate the slugs here (the analogue of tagging a repo `kud-site`)
// and enrich each from the Raycast store API + the monorepo README. New
// extension → add one slug. Authored only; community contributions are excluded.
const RAYCAST_AUTHOR = "kud"
const RAYCAST_SLUGS = [
  "1loc",
  "nerd-font-picker",
  "whimsical",
  "thermoconvert",
  "vlc",
  "gandi",
  "uk-bank-holidays",
  "localsend",
  "espanso",
  "foxhop",
]
const RAYCAST_REPO = "raycast/extensions"
const RAYCAST_FILE = "content/raycast.json"
const FACTS_FILE = "content/projects/repo-facts.json"
const REPOS_FILE = "content/projects/repos.json"

const token = process.env.GITHUB_TOKEN
const headers = {
  Accept: "application/vnd.github+json",
  "User-Agent": "kud-website-sync",
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
}

const api = async (url) => {
  const res = await fetch(url, { headers })
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`)
  return res.json()
}

// Run fn over items, at most `limit` at once. Repos are independent and each one
// is a handful of small fetches, so a serial loop spent the sync waiting on the
// network (87 repos took ~175s on the runner).
const mapPool = async (items, limit, fn) => {
  const results = new Array(items.length)
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      const i = next++
      results[i] = await fn(items[i], i)
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker),
  )
  return results
}

const rawFile = async (slug, path) => {
  const res = await fetch(
    `https://raw.githubusercontent.com/${OWNER}/${slug}/HEAD/${path}`,
    {
      headers: {
        "Cache-Control": "no-cache",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    },
  )
  return res.ok ? res.text() : null
}

const frontmatter = (title, description, hasDocs) =>
  `---\ntitle: ${JSON.stringify(title ?? "")}\ndescription: ${JSON.stringify(
    description ?? "",
  )}${typeof hasDocs === "boolean" ? `\nhasDocs: ${hasDocs}` : ""}\n---\n\n`

const stripLeadingH1 = (markdown) => markdown.replace(/^\s*#\s+.+\n+/, "")

// A README that opens with a fenced code block is using it as an ASCII-art
// banner/logo — GitHub chrome the site hero replaces, so drop it on the landing.
const stripLeadingFence = (markdown) => {
  const trimmed = markdown.replace(/^\s+/, "")
  const match = trimmed.match(/^(```|~~~)[^\n]*\n[\s\S]*?\n\1[^\n]*\n/)
  return match ? trimmed.slice(match[0].length).replace(/^\s+/, "") : markdown
}

// Remove a leading <div|p align="center">…</div> hero (logo/badges/nav links). On
// the landing the site renders its own title + tagline, so the repo's GitHub-flavour
// hero (and its redundant "Website · Documentation" nav links) would only duplicate.
const stripLeadingCenteredHero = (markdown) => {
  const trimmed = markdown.replace(/^\s+/, "")
  if (!/^<(?:div|p)\s+align=["']?center/i.test(trimmed)) return markdown
  const tag = /<\/?(?:div|p)\b[^>]*>/gi
  let depth = 0
  let match
  while ((match = tag.exec(trimmed))) {
    depth += match[0].startsWith("</") ? -1 : 1
    if (depth === 0) return trimmed.slice(tag.lastIndex).replace(/^\s+/, "")
  }
  return markdown
}

// A standalone logo image at the very top is the repo's icon — kud.io shows it
// centred in the site hero instead, so drop the leading one. Guarded to icon/logo
// images (by src or alt) so a leading screenshot is never mistaken for a logo.
const stripLeadingImage = (markdown) => {
  const trimmed = markdown.replace(/^\s+/, "")
  const match = trimmed.match(
    /^(?:<img\b[^>]*\/?>|!\[[^\]]*\]\([^)]*\))\s*(?:\n|$)/i,
  )
  if (!match || !/\b(?:icon|logo)\b/i.test(match[0])) return markdown
  return trimmed.slice(match[0].length).replace(/^\s+/, "")
}

// A wide banner image above the hero is the project's artwork, not chrome: keep it
// at the top of the landing and strip the hero that follows it. Logos and icons are
// left to stripLeadingImage.
const leadingBanner = (markdown) => {
  const trimmed = markdown.replace(/^\s+/, "")
  const match = trimmed.match(
    /^(?:<img\b[^>]*\/?>|!\[[^\]]*\]\([^)]*\))\s*(?:\n|$)/i,
  )
  if (!match || /\b(?:icon|logo)\b/i.test(match[0])) return null
  return {
    image: match[0].trim(),
    rest: trimmed.slice(match[0].length).replace(/^\s+/, ""),
  }
}

// A leading thematic break (---/***/___) left dangling once the hero above it is
// stripped — drop it so the landing doesn't open with a stray rule.
const stripLeadingRule = (markdown) => {
  const trimmed = markdown.replace(/^\s+/, "")
  return /^(-{3,}|\*{3,}|_{3,})\s*(\n|$)/.test(trimmed)
    ? trimmed.replace(/^(-{3,}|\*{3,}|_{3,})\s*\n?/, "")
    : markdown
}

// Strip the README's leading GitHub chrome (title, ASCII banner, centered hero,
// dangling rule) in whatever order it appears, so the landing starts at the first
// real content.
const stripLeadingChrome = (markdown) => {
  const banner = leadingBanner(markdown)
  if (banner) return `${banner.image}\n\n${stripLeadingChrome(banner.rest)}`
  let out = markdown
  for (let i = 0; i < 6; i += 1) {
    const next = stripLeadingRule(
      stripLeadingImage(
        stripLeadingCenteredHero(stripLeadingFence(stripLeadingH1(out))),
      ),
    )
    if (next === out) break
    out = next
  }
  return out
}

// The README's trailing "Full documentation → kud.io/<slug>/docs" footer is handy
// on GitHub but redundant on kud.io — the landing already links to the docs, and
// in the README-as-docs fallback it points at the very page you're reading. Pop
// trailing blank lines, rules, and any docs-link line off the end.
const stripTrailingDocsLink = (markdown, slug) => {
  const docsLink = new RegExp(
    `full documentation|(?:kud\\.io)?/projects/${slug}/docs`,
    "i",
  )
  const lines = markdown.replace(/\s+$/, "").split("\n")
  while (lines.length) {
    const last = lines[lines.length - 1].trim()
    if (
      last === "" ||
      /^(-{3,}|\*{3,}|_{3,})$/.test(last) ||
      docsLink.test(last)
    ) {
      lines.pop()
    } else break
  }
  return `${lines.join("\n")}\n`
}

const RELATIVE = /^(?!https?:|\/\/|\/|#|mailto:|tel:|data:)/i

// Absolutise a README's relative links/images against explicit raw (images,
// src=) and blob (links, href=) bases. The kud-repo and Raycast-monorepo syncs
// share this core, differing only in which bases they pass.
const rewriteLinksAgainst = (markdown, rawBase, blobBase) => {
  const absolute = (rel, base) => {
    try {
      return new URL(rel, base).href
    } catch {
      return rel
    }
  }
  return markdown
    .replace(/(!\[[^\]]*\]\()([^)\s]+)(\))/g, (m, pre, url, post) =>
      RELATIVE.test(url) ? `${pre}${absolute(url, rawBase)}${post}` : m,
    )
    .replace(/(?<!!)(\[[^\]]*\]\()([^)\s]+)(\))/g, (m, pre, url, post) =>
      RELATIVE.test(url) ? `${pre}${absolute(url, blobBase)}${post}` : m,
    )
    .replace(/(\ssrc=")([^"]+)(")/g, (m, pre, url, post) =>
      RELATIVE.test(url) ? `${pre}${absolute(url, rawBase)}${post}` : m,
    )
    .replace(/(\shref=")([^"]+)(")/g, (m, pre, url, post) =>
      RELATIVE.test(url) ? `${pre}${absolute(url, blobBase)}${post}` : m,
    )
}

// A kud repo's relative links resolve against raw/blob URLs for kud/<slug>.
const rewriteLinks = (markdown, slug, srcDir) =>
  rewriteLinksAgainst(
    markdown,
    `https://raw.githubusercontent.com/${OWNER}/${slug}/HEAD/${srcDir}`,
    `https://github.com/${OWNER}/${slug}/blob/HEAD/${srcDir}`,
  )

// Authors can wrap any README region in `<!-- landing:skip -->` … `<!-- landing:/skip -->`
// to keep it off the kud.io landing (e.g. a Development section, contributor notes)
// while leaving it intact on GitHub.
const stripLandingSkips = (markdown) =>
  markdown.replace(
    /<!--\s*landing:skip\s*-->[\s\S]*?<!--\s*landing:\/skip\s*-->/gi,
    "",
  )

// -----------------------------------------------------------------------------

const writeDoc = async (slug, relPath, body) => {
  const file = join(CONTENT_DIR, slug, "docs", relPath)
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, body)
}

// One recursive tree fetch per repo, reused for docs, icon, and landing.mdx
// detection. Returns null on API failure so callers can distinguish "not in
// tree" from "tree lookup failed".
const getTree = async (slug) => {
  try {
    const tree = await api(
      `https://api.github.com/repos/${OWNER}/${slug}/git/trees/HEAD?recursive=1`,
    )
    return tree.tree ?? []
  } catch {
    return null
  }
}

const iconRank = (path) => (/\.svg$/i.test(path) ? 0 : 1)

const findIcon = (slug, tree) => {
  const icons = tree
    .filter((node) => node.type === "blob" && ICON.test(node.path))
    .sort((a, b) => iconRank(a.path) - iconRank(b.path))
  if (icons.length === 0) return null
  return `https://raw.githubusercontent.com/${OWNER}/${slug}/HEAD/${icons[0].path}`
}

// Pull a repo's docs/ folder; returns whether it provides its own docs index
// (docs/index.md or .mdx) and whether it ships any authored .mdx doc. The two
// are tracked separately because the landing's hasDocs answers either. A file
// that cannot build is skipped and reported in `warnings`, never written.
const syncRepoDocs = async (slug, tree, warnings) => {
  const docFiles = tree.filter(
    (node) => node.type === "blob" && /^docs\/.+\.(mdx?|json)$/.test(node.path),
  )
  // Site docs are docs/*.mdx (REPO-CONVENTIONS §6). Once a repo ships any, its
  // .md files are something else: GitHub Pages leftovers, or engineering notes
  // (ADRs, release notes, reverse-engineering maps) that live beside the docs
  // without being them. Only an all-.md docs/ (a legacy docs/index.md) is
  // published as markdown.
  const hasAuthoredMdx = docFiles.some((file) => file.path.endsWith(".mdx"))
  const liveDocFiles = hasAuthoredMdx
    ? docFiles.filter((file) => !file.path.endsWith(".md"))
    : docFiles
  const results = await mapPool(liveDocFiles, 6, async (file) => {
    const rel = file.path.replace(/^docs\//, "")
    const raw = await rawFile(slug, file.path)
    if (!raw) return { hasIndex: false, warning: null }
    const doc = await prepareDoc(rel, raw)
    if (doc.skip) {
      return {
        hasIndex: false,
        warning: `${slug}/docs/${rel}: skipped, ${doc.skip}`,
      }
    }
    await writeDoc(
      slug,
      rel,
      rewriteLinks(doc.text, slug, `${dirname(file.path)}/`),
    )
    return {
      hasIndex: /^index\.mdx?$/i.test(rel),
      warning: doc.note ? `${slug}/docs/${rel}: ${doc.note}` : null,
    }
  })
  let hasIndex = false
  for (const result of results) {
    if (result.hasIndex) hasIndex = true
    if (result.warning) warnings.push(result.warning)
  }
  return { hasIndex, hasMdx: hasAuthoredMdx }
}

const syncRepo = async (repo, warnings) => {
  const slug = repo.name

  const rawTree = await getTree(slug)
  const tree = rawTree ?? []
  const hasLanding =
    rawTree === null ||
    tree.some((node) => node.type === "blob" && node.path === "landing.mdx")
  const icon = findIcon(slug, tree)

  const [{ hasIndex: hasDocsIndex, hasMdx }, readme, landing] =
    await Promise.all([
      syncRepoDocs(slug, tree, warnings),
      rawFile(slug, "README.md"),
      hasLanding ? rawFile(slug, "landing.mdx") : Promise.resolve(null),
    ])
  // The one hasDocs value the landing filter and the page both read: true when
  // the repo ships its own docs index (docs/index.md counts — the .mdx-only
  // render-time test missed those, e.g. jira-cli) or any authored .mdx doc.
  // Stored in the landing's frontmatter so the page never recomputes it.
  const hasDocs = hasDocsIndex || hasMdx
  const isReadmeLanding = (repo.topics ?? []).includes(`${TOPIC}-readme`)

  const cleaned = readme
    ? stripTrailingDocsLink(stripLeadingChrome(readme), slug)
    : null

  // README is the docs first page only when the repo ships no docs/index.
  // If a real docs/index now exists, remove any stale README-fallback index.md.
  if (hasDocsIndex) {
    const stale = join(CONTENT_DIR, slug, "docs", "index.md")
    await unlink(stale).catch(() => {})
  } else if (cleaned) {
    await writeDoc(
      slug,
      "index.md",
      frontmatter(repo.name, repo.description) +
        rewriteLinks(cleaned, slug, ""),
    )
  }

  // The README rendered as the project's landing page. `landing:skip` regions are
  // dropped and relative links/images are absolutised to the repo. When the repo
  // ships docs the landing is a pitch distilled from the README (intro plus the
  // features/install/usage sections); without docs, and for README-is-the-product
  // repos, the full README is kept. Written as .md (not .mdx) so a stray brace in
  // any of 30+ READMEs can't fail the static build.
  if (cleaned) {
    await mkdir(README_DIR, { recursive: true })
    const skipped = stripLandingSkips(cleaned)
    const pitched =
      hasDocs && !isReadmeLanding ? filterLanding(skipped) : skipped
    const words = countWords(pitched)
    if (hasDocs && !isReadmeLanding && words > LANDING_WORD_BUDGET) {
      console.warn(
        `[sync] ${slug} landing is ${words} words (budget ~${LANDING_WORD_BUDGET})`,
      )
    }
    await writeFile(
      join(README_DIR, `${slug}.md`),
      frontmatter(repo.name, repo.description, hasDocs) +
        rewriteLinks(pitched, slug, ""),
    )
  }

  // An authored landing.mdx in the repo overrides the README landing; it uses the
  // website's component kit (<Hero>, <Showcase>…) and evolves with the project on
  // its main branch.
  if (landing) {
    await mkdir(LANDINGS_DIR, { recursive: true })
    await writeFile(join(LANDINGS_DIR, `${slug}.mdx`), landing)
  }

  return { slug, icon }
}

// A package.json, or null when the repo has none at that path. Only a 404
// means "none": any other failure throws, so a transient error is never
// stored as a fact and then trusted until the repo's next push.
const readPackage = async (slug, path) => {
  const file = `${path ? `${path}/` : ""}package.json`
  const res = await fetch(
    `https://raw.githubusercontent.com/${OWNER}/${slug}/HEAD/${file}`,
    {
      headers: {
        "Cache-Control": "no-cache",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    },
  )
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${file}`)
  try {
    return packageFact(JSON.parse(await res.text()))
  } catch {
    return null
  }
}

// The highest semver tag and the date of its commit (a tag has none of its
// own in the listing). A failed date lookup costs only the date.
const readTag = async (slug, previous) => {
  const latest = latestSemverTag(
    await api(
      `https://api.github.com/repos/${OWNER}/${slug}/tags?per_page=100`,
    ),
  )
  if (!latest) return null
  let date = reusableDate(previous, latest)
  if (date === undefined) {
    date = null
    if (latest.sha) {
      try {
        const commit = await api(
          `https://api.github.com/repos/${OWNER}/${slug}/commits/${latest.sha}`,
        )
        date = commit.commit?.committer?.date ?? null
      } catch {
        // Keep the version without its date.
      }
    }
  }
  return { ...latest, date }
}

const readSurfaceDeclarations = async () => {
  const declarations = []
  let entries = []
  try {
    entries = await readdir(CONTENT_DIR, { withFileTypes: true })
  } catch {
    return declarations
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const decl = await readJson(join(CONTENT_DIR, entry.name, "surfaces.json"))
    if (Array.isArray(decl.surfaces)) declarations.push(decl)
  }
  return declarations
}

// content/projects/repo-facts.json: per repo, its package.json facts (root and
// any monorepo surface folder) and its latest semver tag, so the build reads
// releases from disk instead of asking GitHub for each project. The file
// changes only when a fact does, so it never commits (and deploys) on its own.
// A repo that fails keeps its previous entry.
const syncRepoFacts = async (repos, { prune }) => {
  const previous = await readJson(FACTS_FILE)
  const pathsByRepo = surfacePathsByRepo(await readSurfaceDeclarations())
  const facts = prune ? {} : { ...previous }
  const failed = []
  await mapPool(repos, 8, async (repo) => {
    const slug = repo.name
    const before = previous[slug]
    try {
      const packages = {}
      for (const path of pathsByRepo[slug] ?? [""])
        packages[path] = await readPackage(slug, path)
      facts[slug] = { packages, tag: await readTag(slug, before?.tag) }
    } catch (error) {
      if (before) facts[slug] = before
      failed.push(
        `${slug}: release facts kept from last run (${error.message})`,
      )
    }
  })
  await writeFile(FACTS_FILE, `${JSON.stringify(sortFacts(facts), null, 2)}\n`)
  return { failed }
}

const readJson = async (path) => {
  try {
    return JSON.parse(await readFile(path, "utf8"))
  } catch {
    return {}
  }
}

// Slugs whose content/projects/<slug>/app.json sets `listed: true`: live apps
// with no public repo, authored here, which the prune must never remove.
const readListedSlugs = async () => {
  const entries = await readdir(CONTENT_DIR, { withFileTypes: true }).catch(
    () => [],
  )
  const slugs = []
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const app = await readJson(join(CONTENT_DIR, entry.name, "app.json"))
    if (app.listed === true) slugs.push(entry.name)
  }
  return slugs
}

// One Raycast extension: pull its store metadata, render the monorepo README at
// the published commit as the landing, and return a compact record for
// content/raycast.json (read at render time by lib/raycast.ts). Returns null if
// the store API doesn't know the slug.
const syncRaycastExtension = async (slug) => {
  let meta
  try {
    meta = await api(
      `https://backend.raycast.com/api/v1/extensions/${RAYCAST_AUTHOR}/${slug}`,
    )
  } catch (error) {
    console.warn(`[sync] raycast ${slug} skipped: ${error.message}`)
    return null
  }

  // The monorepo folder isn't always the store slug (e.g. thermoconvert lives in
  // extensions/thermo-convert), so trust the API's relative_path. Fetch the README
  // from the monorepo's main branch (not the pinned published SHA), so a merged
  // README PR shows on kud.io within the hour without waiting for a republish.
  const dir = (meta.relative_path ?? `extensions/${slug}`).replace(/\/+$/, "")
  // Route slug is namespaced so an extension can never collide with a kud repo of
  // the same name in the shared /projects/<slug> space. The bare store slug stays
  // the canonical Raycast identifier (API, store URL, install deep link).
  const routeSlug = `raycast-${slug}`
  const readme = await fetch(
    `https://raw.githubusercontent.com/${RAYCAST_REPO}/HEAD/${dir}/README.md`,
  ).then((res) => (res.ok ? res.text() : null))

  if (readme) {
    await mkdir(README_DIR, { recursive: true })
    await writeFile(
      join(README_DIR, `${routeSlug}.md`),
      frontmatter(meta.title, meta.description) +
        rewriteLinksAgainst(
          stripLandingSkips(stripLeadingChrome(readme)),
          `https://raw.githubusercontent.com/${RAYCAST_REPO}/HEAD/${dir}/`,
          `https://github.com/${RAYCAST_REPO}/blob/HEAD/${dir}/`,
        ),
    )
  }

  const icon = meta.icons?.dark || meta.icons?.light || null
  const storeUrl =
    meta.store_url ?? `https://www.raycast.com/${RAYCAST_AUTHOR}/${slug}`
  // The Raycast deep link the store's "Install Extension" button uses — opens
  // the extension straight in the Raycast app (raycast://extensions/<handle>/<name>).
  const installUrl = `${storeUrl.replace(
    "https://www.raycast.com/",
    "raycast://extensions/",
  )}?source=webstore`

  return {
    icon,
    record: {
      slug: routeSlug,
      name: meta.title ?? slug,
      description: meta.description ?? null,
      icon,
      tags: (meta.categories ?? []).map((category) =>
        category.toLowerCase().replace(/\s+/g, "-"),
      ),
      repoUrl: `https://github.com/${RAYCAST_REPO}/tree/main/${dir}`,
      storeUrl,
      installUrl,
      downloads: meta.download_count ?? 0,
      updatedAt: meta.updated_at
        ? new Date(meta.updated_at * 1000).toISOString()
        : new Date(0).toISOString(),
    },
  }
}

// Sync every curated Raycast extension; writes content/raycast.json and returns
// a slug → icon-URL map to fold into icons.json.
const syncRaycast = async () => {
  const records = []
  const icons = {}
  const results = await mapPool(RAYCAST_SLUGS, 8, (slug) =>
    syncRaycastExtension(slug),
  )
  for (const result of results) {
    if (!result) continue
    records.push(result.record)
    if (result.icon) icons[result.record.slug] = result.icon
  }
  if (records.length > 0) {
    await writeFile(RAYCAST_FILE, `${JSON.stringify(records, null, 2)}\n`)
  }
  return icons
}

// A repo renamed or untagged since the last run leaves its old content/projects/<slug>/,
// content/readmes/<slug>.md and content/landings/<slug>.mdx behind. Left in place, a stale
// content/projects/<slug>/docs/ keeps generateStaticParams emitting the dead slug, so its
// /projects/<slug>/docs page prerenders 200 forever. Prune any slug this run didn't produce.
// The caller guards on a non-empty repo search so a transient GitHub failure can't wipe
// everything; Raycast readmes are validated against the curated slug list, not this run's
// successes, so a transient store-API failure can't prune a good page. icons.json (a file at
// the CONTENT_DIR root) is untouched — only <slug>/ directories are pruned there.
const pruneOrphans = async ({ projects, readmes, landings }) => {
  const removed = []
  const listing = async (dir) => {
    try {
      return await readdir(dir, { withFileTypes: true })
    } catch {
      return []
    }
  }
  for (const entry of await listing(CONTENT_DIR)) {
    if (!entry.isDirectory() || projects.has(entry.name)) continue
    await rm(join(CONTENT_DIR, entry.name), { recursive: true, force: true })
    removed.push(`${CONTENT_DIR}/${entry.name}`)
  }
  const pruneFiles = async (dir, valid, ext) => {
    for (const entry of await listing(dir)) {
      if (!entry.isFile() || !entry.name.endsWith(ext)) continue
      if (valid.has(entry.name.slice(0, -ext.length))) continue
      await unlink(join(dir, entry.name))
      removed.push(`${dir}/${entry.name}`)
    }
  }
  await pruneFiles(README_DIR, readmes, ".md")
  await pruneFiles(LANDINGS_DIR, landings, ".mdx")
  return removed
}

// Paginated, because the single per_page=100 call this replaced would have dropped
// projects off the site with no error at all once the tagged set passed 100.
// A PARTIAL result is worse than none here: pruneOrphans deletes content for any
// slug missing from this list, so a page that fails mid-run would wipe every project
// after it. Any page error therefore discards the whole run and leaves content as-is.
const searchRepos = async () => {
  const perPage = 100
  const repos = []
  for (let page = 1; ; page += 1) {
    const result = await api(
      `https://api.github.com/search/repositories?q=user:${OWNER}+topic:${TOPIC}+archived:false&per_page=${perPage}&page=${page}`,
    )
    // GitHub answers 200 with what it had when its own search times out.
    if (!Array.isArray(result.items) || result.incomplete_results)
      throw new Error("incomplete search results")
    const items = result.items
    repos.push(...items)
    if (items.length < perPage || repos.length >= (result.total_count ?? 0))
      break
  }
  return repos
}

// The tagged repos, saved as content/projects/repos.json for the build to fall
// back on (lib/tagged-repos.ts). A list missing too many saved repos is refused
// like a failed search: saving it would lose the last good list, and pruning on
// it would delete the content of every repo it left out. When the removals are
// real, run this by hand with --accept-removals and commit the result.
const findRepos = async (acceptRemovals) => {
  const found = await searchRepos()
  const saved = parseSavedRepos(await readFile(REPOS_FILE, "utf8").catch(() => ""))
  if (!acceptRemovals && isImplausiblyShort(found, saved))
    throw new Error(
      `${missingRepos(found, saved).length} of ${saved.length} saved repos are missing from it; if they are really gone, run again with --accept-removals`,
    )
  if (found.length > 0)
    await writeFile(REPOS_FILE, serialiseRepos(reposToSave(found, saved)))
  return found
}

const main = async () => {
  const start = Date.now()
  const spinner = ora("fetching repos…").start()

  // --only=a,b syncs just those repos (by name). A partial run skips Raycast
  // and never prunes: everything it did not visit would look orphaned.
  const onlyArg = process.argv.find((arg) => arg.startsWith("--only="))
  const only = onlyArg
    ? new Set(
        onlyArg
          .slice("--only=".length)
          .split(/[\s,]+/)
          .filter(Boolean),
      )
    : null

  const acceptRemovals = process.argv.includes("--accept-removals")
  const found = await findRepos(acceptRemovals).catch((error) => {
    spinner.warn(`github topic search failed: ${error.message}`)
    return []
  })
  const repos = only ? found.filter((repo) => only.has(repo.name)) : found
  if (only) {
    const missing = [...only].filter(
      (name) => !repos.some((r) => r.name === name),
    )
    if (missing.length)
      spinner.warn(`not tagged for the site, skipped: ${missing.join(", ")}`)
  }

  // Start from the existing map so a transient GitHub or Raycast API failure
  // can't wipe icons synced on an earlier run; this run's results overlay it.
  const icons = await readJson(join(CONTENT_DIR, "icons.json"))
  const synced = []
  const warnings = []
  await mapPool(repos, 8, async (repo) => {
    spinner.text = repo.name
    // One repo's failure never stops the others. Its slug still counts as
    // synced, so pruneOrphans keeps its last good content instead of deleting it.
    try {
      const { slug, icon } = await syncRepo(repo, warnings)
      synced.push(slug)
      if (icon) icons[slug] = icon
    } catch (error) {
      synced.push(repo.name)
      warnings.push(
        `${repo.name}: sync failed, kept previous content (${error.message})`,
      )
    }
  })

  // Pruned only on a full run over a non-empty search, like the content
  // below: a partial or failed search must not drop every other repo's facts.
  const factsRun = await syncRepoFacts(repos, {
    prune: !only && repos.length > 0,
  })
  warnings.push(...factsRun.failed)

  const raycastIcons = only ? {} : await syncRaycast()
  Object.assign(icons, raycastIcons)

  // Drop content for slugs no longer live (e.g. a repo renamed away). Guarded on a non-empty
  // search so a transient GitHub outage (repos: []) can't prune every project at once.
  // A listed app (`listed: true` in its app.json) has no tagged repo, so no run
  // produces its slug; its content/projects/<slug>/app.json is authored here and
  // must stay.
  const listedSlugs = await readListedSlugs()
  const pruned =
    !only && repos.length > 0
      ? await pruneOrphans({
          projects: new Set([...synced, ...listedSlugs]),
          readmes: new Set([
            ...synced,
            ...RAYCAST_SLUGS.map((slug) => `raycast-${slug}`),
          ]),
          landings: new Set(synced),
        })
      : []

  // Sorted keys keep icons.json diffs stable across runs (the GitHub search
  // returns repos in a non-deterministic order otherwise).
  const sorted = Object.fromEntries(
    Object.keys(icons)
      .sort()
      .map((key) => [key, icons[key]]),
  )
  await writeFile(
    join(CONTENT_DIR, "icons.json"),
    `${JSON.stringify(sorted, null, 2)}\n`,
  )

  for (const warning of warnings) spinner.warn(warning)

  const elapsed = ((Date.now() - start) / 1000).toFixed(1)
  spinner.succeed(
    `synced ${synced.length} repos, ${Object.keys(raycastIcons).length} extensions, ${Object.keys(sorted).length} icons, ${pruned.length} pruned in ${elapsed}s`,
  )
}

export {
  stripLeadingH1,
  stripLeadingFence,
  stripLeadingCenteredHero,
  stripLeadingImage,
  stripLeadingChrome,
  stripTrailingDocsLink,
  stripLandingSkips,
  rewriteLinks,
}

// Only run the sync when executed directly (node scripts/sync-content.js), not
// when imported (e.g. a test exercising the helpers against fixture READMEs).
if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    await main()
  } catch (error) {
    ora().fail(`sync failed: ${error.message}`)
  }
}
