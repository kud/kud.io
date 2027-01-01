// Pulls published blog posts from a Notion database into content/blog/<slug>.md,
// mirroring every Notion-hosted file into public/blog/<slug>/. Notion is the
// single source of truth; this repo holds a committed cache of it. Runs as part
// of the refresh workflow and never fails the build.
//
// Written as .md (not .mdx) on purpose: Notion cannot emit JSX, so an MDX
// compiler would only add the stray-brace failure mode without buying anything.
// Same reasoning as the READMEs in sync-content.js, one step further.
import { createHash } from "node:crypto"
import {
  access,
  mkdir,
  readdir,
  readFile,
  rm,
  unlink,
  writeFile,
} from "node:fs/promises"
import { basename, join } from "node:path"
import { Client } from "@notionhq/client"
import ora from "ora"
import sharp from "sharp"
import { coverImageOf, writeCoverImages } from "./cover-images.js"
import { shareImageOf, writeShareImages } from "./share-images.js"
import { richText } from "./lib/notion-markdown.js"

const CONTENT_DIR = "content/blog"
const IMAGE_DIR = "public/blog"
const REDIRECTS_FILE = "content/blog-redirects.json"

const token = process.env.NOTION_TOKEN
const databaseId = process.env.NOTION_BLOG_DATABASE_ID

// Notion allows ~3 requests/second sustained. Every call goes through pace() so
// a long post's recursive block walk can't trip a 429 mid-sync.
const PACE_MS = 350
let lastCall = 0
const pace = async () => {
  const wait = PACE_MS - (Date.now() - lastCall)
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
  lastCall = Date.now()
}

const notion = token ? new Client({ auth: token }) : null

// Every list endpoint caps at 100 and paginates. Forgetting the cursor on
// blocks.children.list truncates a long post at block 101 with a green build and
// no error anywhere, so both call sites go through this.
const collectAll = async (fetchPage) => {
  const results = []
  let cursor
  do {
    await pace()
    const page = await fetchPage(cursor)
    results.push(...page.results)
    cursor = page.has_more ? page.next_cursor : undefined
  } while (cursor)
  return results
}

// ---------------------------------------------------------------------------
// Rich text → Markdown
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Mirrored files
// ---------------------------------------------------------------------------

const EXT_BY_TYPE = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/svg+xml": "svg",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
  "video/ogg": "ogv",
}

// A signed URL's pathname still ends in the real filename, so it is the fallback
// when the response carries a content-type we don't map. Anchored and length-
// bounded because a URL with no extension at all would otherwise hand back the
// whole final path segment as one.
const extensionOf = (url, contentType, fallback) =>
  EXT_BY_TYPE[contentType?.split(";")[0].trim() ?? ""] ??
  new URL(url).pathname.match(/\.([a-z0-9]{2,5})$/i)?.[1]?.toLowerCase() ??
  fallback

const fileExists = (path) =>
  access(path).then(
    () => true,
    () => false,
  )

// Notion serves files as signed S3 URLs carrying X-Amz-Expires=3600, and the
// signature changes on every fetch. Naming the mirrored file from the URL would
// therefore produce a new file on every run — an hourly commit and an hourly
// deploy, forever. The bytes are the only stable identity.
//
// Writing the signed URL itself into the markdown is the same failure with a
// second edge: the link is dead an hour after the sync that wrote it. Every
// Notion-hosted file goes through here, whatever the block type.
const mirrorFile = async (url, slug, fallbackExt, { compress = false } = {}) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} fetching file`)
  const bytes = Buffer.from(await res.arrayBuffer())
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 12)
  const ext = extensionOf(url, res.headers.get("content-type"), fallbackExt)
  const dir = join(IMAGE_DIR, slug)
  await mkdir(dir, { recursive: true })
  if (compress && ext === "png") {
    const webpPath = join(dir, `${hash}.webp`)
    if (await fileExists(webpPath)) return `/blog/${slug}/${hash}.webp`
    const webp = await sharp(bytes)
      .rotate()
      .webp({ quality: 88, effort: 6 })
      .toBuffer()
      .catch(() => null)
    if (webp && webp.length < bytes.length) {
      await writeFile(webpPath, webp)
      return `/blog/${slug}/${hash}.webp`
    }
  }
  await writeFile(join(dir, `${hash}.${ext}`), bytes)
  return `/blog/${slug}/${hash}.${ext}`
}

const fileUrl = (file) =>
  file?.type === "external" ? file.external.url : file?.file?.url

// Only a Notion-hosted file expires and needs mirroring. An external one is
// someone else's URL — a YouTube page, a CDN image — and fetching it would
// mirror whatever that host serves, which for a video page is HTML.
const isNotionHosted = (file) => file?.type === "file"

// ---------------------------------------------------------------------------
// Code fences
// ---------------------------------------------------------------------------

// Notion's code-block language names are not Shiki grammar ids — it offers
// "Plain Text", "ARM assembly" and friends from a dropdown. Anything unmapped
// falls back to `text`, which Shiki treats as "don't highlight" rather than
// throwing. This mapping IS the guard: Shiki never sees a language it lacks.
const SHIKI_LANGUAGE = {
  "plain text": "text",
  bash: "bash",
  shell: "shell",
  javascript: "javascript",
  typescript: "typescript",
  json: "json",
  html: "html",
  css: "css",
  scss: "scss",
  python: "python",
  ruby: "ruby",
  rust: "rust",
  go: "go",
  java: "java",
  "c++": "cpp",
  "c#": "csharp",
  c: "c",
  php: "php",
  swift: "swift",
  kotlin: "kotlin",
  sql: "sql",
  yaml: "yaml",
  toml: "toml",
  markdown: "markdown",
  mermaid: "mermaid",
  diff: "diff",
  docker: "docker",
  graphql: "graphql",
  elixir: "elixir",
  lua: "lua",
  r: "r",
  scala: "scala",
  haskell: "haskell",
  makefile: "makefile",
  nix: "nix",
  vim: "viml",
  powershell: "powershell",
  "objective-c": "objective-c",
  dart: "dart",
  zig: "zig",
}

const shikiLanguage = (notionLanguage) =>
  SHIKI_LANGUAGE[(notionLanguage ?? "").toLowerCase()] ?? "text"

// ---------------------------------------------------------------------------
// Blocks → Markdown
// ---------------------------------------------------------------------------

const indent = (markdown, spaces = 2) =>
  markdown
    .split("\n")
    .map((line) => (line ? " ".repeat(spaces) + line : line))
    .join("\n")

const renderBlock = async (block, context) => {
  const { slug, depth } = context
  const kids = async (spaces = 2) =>
    block.has_children && depth < 5
      ? indent(
          await renderBlocks(block.id, { ...context, depth: depth + 1 }),
          spaces,
        )
      : ""

  switch (block.type) {
    case "paragraph":
      return [richText(block.paragraph.rich_text), await kids(0)]
        .filter(Boolean)
        .join("\n\n")
    case "heading_1":
      return `# ${richText(block.heading_1.rich_text)}`
    case "heading_2":
      return `## ${richText(block.heading_2.rich_text)}`
    case "heading_3":
      return `### ${richText(block.heading_3.rich_text)}`
    case "bulleted_list_item":
      return [`- ${richText(block.bulleted_list_item.rich_text)}`, await kids()]
        .filter(Boolean)
        .join("\n")
    case "numbered_list_item":
      return [
        `1. ${richText(block.numbered_list_item.rich_text)}`,
        await kids(3),
      ]
        .filter(Boolean)
        .join("\n")
    case "to_do":
      return `- [${block.to_do.checked ? "x" : " "}] ${richText(block.to_do.rich_text)}`
    case "quote":
      return `> ${richText(block.quote.rich_text)}`
    // Rendered as a blockquote led by its emoji, so the element map can style
    // callouts distinctly without needing a marker Markdown can't carry.
    case "callout":
      return `> ${block.callout.icon?.emoji ?? ""} ${richText(block.callout.rich_text)}`.trim()
    // Markdown has no disclosure primitive and raw HTML is escaped, so a toggle
    // flattens to a bold lead-in plus its children. Nothing is lost but the fold.
    case "toggle":
      return [`**${richText(block.toggle.rich_text)}**`, await kids(0)]
        .filter(Boolean)
        .join("\n\n")
    case "code":
      return [
        `\`\`\`${shikiLanguage(block.code.language)}`,
        block.code.rich_text.map((node) => node.plain_text).join(""),
        "```",
      ].join("\n")
    case "divider":
      return "---"
    // An external image is mirrored too, deliberately: the fetch returns real
    // image bytes either way, and a hotlink is one more thing that can 404.
    case "image": {
      const url = fileUrl(block.image)
      if (!url) return ""
      const alt = richText(block.image.caption).replace(/[[\]]/g, "")
      return `![${alt}](${await mirrorFile(url, slug, "png", { compress: true })})`
    }
    case "bookmark":
      return `[${block.bookmark.url}](${block.bookmark.url})`
    // Always an author-supplied URL to somebody else's page, never a Notion
    // file — so there is nothing here to expire.
    case "embed":
      return `[${block.embed.url}](${block.embed.url})`
    case "video": {
      const url = fileUrl(block.video)
      if (!url) return ""
      const href = isNotionHosted(block.video)
        ? await mirrorFile(url, slug, "mp4")
        : url
      // The caption rides on the next line of the same paragraph, links and
      // all, so lib/blog.ts can show it as the video's <figcaption>. Inside the
      // link text it would lose its own links to the bracket stripping.
      const caption = richText(block.video.caption).trim()
      return caption ? `[Video](${href})\n${caption}` : `[Video](${href})`
    }
    case "equation":
      return `\`${block.equation.expression}\``
    case "table":
      return await renderTable(block)
    case "column_list":
    case "column":
      return await kids(0)
    default:
      return ""
  }
}

const renderTable = async (block) => {
  await pace()
  const rows = await collectAll((cursor) =>
    notion.blocks.children.list({ block_id: block.id, start_cursor: cursor }),
  )
  const cells = rows
    .filter((row) => row.type === "table_row")
    .map((row) => row.table_row.cells.map((cell) => richText(cell)))
  if (!cells.length) return ""
  const [head, ...body] = block.table.has_column_header
    ? cells
    : [cells[0].map(() => ""), ...cells]
  return [
    `| ${head.join(" | ")} |`,
    `| ${head.map(() => "---").join(" | ")} |`,
    ...body.map((row) => `| ${row.join(" | ")} |`),
  ].join("\n")
}

const renderBlocks = async (blockId, context) => {
  const blocks = await collectAll((cursor) =>
    notion.blocks.children.list({ block_id: blockId, start_cursor: cursor }),
  )
  const rendered = []
  for (const block of blocks) rendered.push(await renderBlock(block, context))
  return rendered.filter(Boolean).join("\n\n")
}

// ---------------------------------------------------------------------------
// Properties
// ---------------------------------------------------------------------------

const plain = (property) =>
  (property?.title ?? property?.rich_text ?? [])
    .map((node) => node.plain_text)
    .join("")
    .trim()

const slugify = (title) =>
  title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80)

const frontmatter = (fields) =>
  [
    "---",
    ...Object.entries(fields)
      .filter(([, value]) => value !== undefined && value !== "")
      .map(([key, value]) => `${key}: ${JSON.stringify(value)}`),
    "---",
    "",
    "",
  ].join("\n")

// A slug derived from the title silently 404s the old URL the day a post is
// renamed. Writing it back the first time a post publishes pins the permalink in
// Notion, where it is visible and editable, rather than leaving it implicit.
const writeBackSlug = async (page, slug) => {
  await pace()
  await notion.pages.update({
    page_id: page.id,
    properties: { Slug: { rich_text: [{ text: { content: slug } }] } },
  })
}

// ---------------------------------------------------------------------------
// Sync
// ---------------------------------------------------------------------------

// The 2025-09-03 API replaced databases.query with dataSources.query. Resolving
// the data source per run rather than hardcoding its id means a Notion-side
// change can't break the build silently.
const resolveDataSourceId = async () => {
  await pace()
  const database = await notion.databases.retrieve({ database_id: databaseId })
  const id = database.data_sources?.[0]?.id
  if (!id) throw new Error("database exposes no data source")
  return id
}

const syncPost = async (page) => {
  const title = plain(page.properties.Name) || "Untitled"
  const existing = plain(page.properties.Slug)
  const slug = existing || slugify(title)
  const body = await renderBlocks(page.id, { slug, depth: 0 })

  await mkdir(CONTENT_DIR, { recursive: true })
  await writeFile(
    join(CONTENT_DIR, `${slug}.md`),
    frontmatter({
      title,
      description: plain(page.properties.Summary),
      date: page.properties.Published?.date?.start ?? "",
      slug,
      tags: (page.properties.Tags?.multi_select ?? []).map((tag) => tag.name),
      cover: fileUrl(page.cover)
        ? await mirrorFile(fileUrl(page.cover), slug, "png")
        : undefined,
      updated: page.last_edited_time,
    }) + body,
  )

  if (!existing) await writeBackSlug(page, slug)
  return slug
}

// Collect every filename inside public/blog/<slug>/ that a post's markdown
// references directly (cover, inline images, videos) or derives from its cover
// (.hero.webp, .thumb.webp, .preview.webp, .share.jpg). Anything else in that
// directory is a replaced or removed asset left behind by an earlier sync.
export const referencedBlogFiles = (slug, markdown) => {
  const live = new Set()
  const prefix = `/blog/${slug}/`

  const coverLine = markdown.match(/^cover: (.+)$/m)?.[1]
  if (coverLine) {
    try {
      const cover = JSON.parse(coverLine)
      if (typeof cover === "string" && cover.startsWith(prefix)) {
        live.add(basename(decodeURI(cover)))
        for (const kind of ["hero", "thumb", "preview"]) {
          live.add(basename(decodeURI(coverImageOf(cover, kind))))
        }
        live.add(basename(decodeURI(shareImageOf(cover))))
      }
    } catch {
      // Malformed frontmatter line: fall back to scanning raw paths below.
    }
  }

  for (const match of markdown.matchAll(/\/blog\/([^\s)"'>]+)/g)) {
    const decoded = decodeURI(`/${match[0].slice(1)}`)
    if (!decoded.startsWith(prefix)) continue
    const rel = decoded.slice(prefix.length)
    if (rel && !rel.includes("/")) live.add(rel)
  }

  return live
}

// Removes stale/replaced image and video files inside each synced post's
// mirror directory. Safe to run on partial (--latest / --slug) syncs too,
// because it only inspects directories for slugs whose markdown was just written.
export const prunePostMirrors = async (
  kept,
  { contentDir = CONTENT_DIR, imageDir = IMAGE_DIR } = {},
) => {
  let removed = 0
  for (const slug of kept) {
    const markdown = await readFile(join(contentDir, `${slug}.md`), "utf8").catch(
      () => null,
    )
    if (markdown === null) continue
    const live = referencedBlogFiles(slug, markdown)
    const dir = join(imageDir, slug)
    const entries = await readdir(dir, { withFileTypes: true }).catch(() => [])
    for (const entry of entries) {
      if (!entry.isFile() || live.has(entry.name)) continue
      await unlink(join(dir, entry.name)).catch(() => {})
      removed += 1
    }
  }
  return removed
}

// Only prunes when at least one post synced successfully, so a transient Notion
// failure can't empty the blog.
//
// Both halves of a post are pruned — and stale files inside kept post folders
// too. A rename or an unpublish leaves a stale .md AND a stale mirror directory,
// and replacing a cover or inline image leaves the old hashed bytes and its
// derived sizes behind permanently.
export const pruneStale = async (
  kept,
  { contentDir = CONTENT_DIR, imageDir = IMAGE_DIR } = {},
) => {
  if (!kept.size) return 0
  let removed = 0

  const files = await readdir(contentDir).catch(() => [])
  for (const file of files) {
    if (!file.endsWith(".md")) continue
    if (kept.has(file.replace(/\.md$/, ""))) continue
    await unlink(join(contentDir, file)).catch(() => {})
    removed += 1
  }

  const mirrors = await readdir(imageDir, { withFileTypes: true }).catch(
    () => [],
  )
  for (const entry of mirrors) {
    if (!entry.isDirectory() || kept.has(entry.name)) continue
    await rm(join(imageDir, entry.name), { recursive: true, force: true })
    removed += 1
  }

  removed += await prunePostMirrors(kept, { contentDir, imageDir })

  return removed
}

const datedPath = (page) => {
  const date = page.properties.Published?.date?.start
  const slug = plain(page.properties.Slug)
  if (!date || !slug) return undefined
  return `/blog/${date.slice(0, 10).replaceAll("-", "/")}/${slug}`
}

// A Retired post leaves the site but keeps its URL working: it redirects to the
// index. next.config.mjs reads the file, and holds by hand the rare redirect to
// the post that replaced one.
const writeRedirects = async (dataSourceId) => {
  const retired = await collectAll((cursor) =>
    notion.dataSources.query({
      data_source_id: dataSourceId,
      start_cursor: cursor,
      filter: { property: "Status", select: { equals: "Retired" } },
    }),
  )

  const redirects = retired.flatMap((page) => {
    const source = datedPath(page)
    return source ? [{ source, destination: "/blog" }] : []
  })

  await writeFile(REDIRECTS_FILE, JSON.stringify(redirects, null, 2) + "\n")
  return redirects.length
}

const main = async () => {
  if (!notion || !databaseId) {
    ora().warn(
      "[blog] NOTION_TOKEN or NOTION_BLOG_DATABASE_ID unset — skipping blog sync",
    )
    return
  }

  const spinner = ora("notion: resolving data source…").start()
  const dataSourceId = await resolveDataSourceId()

  const pages = await collectAll((cursor) =>
    notion.dataSources.query({
      data_source_id: dataSourceId,
      start_cursor: cursor,
      filter: { property: "Status", select: { equals: "Published" } },
      sorts: [{ property: "Published", direction: "descending" }],
    }),
  )

  // A partial run, for a quick refresh after editing a post:
  //   --latest=N    the N newest published posts (--latest alone is 1)
  //   --slug=a,b    those posts, by slug or exact title
  // Every other post keeps its committed copy, so nothing is pruned: the kept
  // set would only hold the ones visited.
  const latestArg = process.argv.find((arg) => /^--latest(=\d+)?$/.test(arg))
  const latestCount = latestArg ? Number(latestArg.split("=")[1] ?? 1) : 0
  const slugArg = process.argv.find((arg) => arg.startsWith("--slug="))
  const wanted = slugArg
    ? slugArg
        .slice("--slug=".length)
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
    : []
  const keys = (page) => [
    (plain(page.properties.Slug) || "").toLowerCase(),
    (plain(page.properties.Name) || "").toLowerCase(),
  ]
  const latestOnly = latestCount > 0 || wanted.length > 0
  const selected = wanted.length
    ? pages.filter((page) => keys(page).some((key) => wanted.includes(key)))
    : latestCount > 0
      ? pages.slice(0, latestCount)
      : pages
  const missing = wanted.filter(
    (want) => !pages.some((page) => keys(page).includes(want)),
  )
  if (missing.length)
    console.warn(`[blog] not among published posts: ${missing.join(", ")}`)

  const kept = new Set()
  let skipped = 0

  // Per-post isolation: one malformed post is skipped and logged, never allowed
  // to take down the build for every other post.
  for (const page of selected) {
    const label = plain(page.properties.Name) || page.id
    spinner.text = `notion: ${label}`
    try {
      kept.add(await syncPost(page))
    } catch (error) {
      skipped += 1
      console.warn(`[blog] ${label} skipped: ${error.message}`)
    }
  }

  const removed = latestOnly
    ? await prunePostMirrors(kept)
    : await pruneStale(kept)
  const redirected = await writeRedirects(dataSourceId)
  const shared = await writeShareImages()
  const sized = await writeCoverImages()
  spinner.succeed(
    `blog: ${kept.size} post(s)${skipped ? `, ${skipped} skipped` : ""}${
      removed ? `, ${removed} pruned` : ""
    }${redirected ? `, ${redirected} redirected` : ""}${
      shared ? `, ${shared} share image(s)` : ""
    }${sized ? `, ${sized} cover size(s)` : ""}`,
  )
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    await main()
  } catch (error) {
    ora().fail(`blog sync failed: ${error.message}`)
  }
}
