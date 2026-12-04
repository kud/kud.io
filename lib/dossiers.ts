// The dossiers' content layer: content/dossiers/<slug>.md, written by
// scripts/sync-notion.js from the Blog database's Kind = Dossier rows. Like the
// blog it reads plain Markdown, and it shares the blog's frontmatter reader and
// code highlighter; what is its own is the chart fence (lib/dossiers/rehype-chart.ts)
// and the footnotes, which gather into a closing "Sources and method" section.
import { readFile, readdir } from "node:fs/promises"
import { join } from "node:path"
import { Fragment, jsx, jsxs } from "react/jsx-runtime"
import type { ReactNode } from "react"
import rehypeReact from "rehype-react"
import rehypeShiki from "@shikijs/rehype"
import rehypeSlug from "rehype-slug"
import remarkGfm from "remark-gfm"
import remarkParse from "remark-parse"
import remarkRehype from "remark-rehype"
import { unified } from "unified"
import type { Components } from "hast-util-to-jsx-runtime"
import {
  diffTransformer,
  parseFrontmatter,
  rehypeBlogMermaid,
  SHIKI_THEME,
} from "@/lib/blog"
import { hastText, rehypeVideo, type HastNode } from "@/lib/rehype-video"
import { rehypeChart } from "@/lib/dossiers/rehype-chart"
import { dataAsOf } from "@/lib/dossiers/as-of"

const CONTENT_DIR = "content/dossiers"

export type Dossier = {
  slug: string
  title: string
  description: string
  date: string
  // "October 2026": when the figures were taken, not when the piece was written.
  dataAsOf: string
  // A placeholder awaiting its Notion text: noindexed and kept out of every
  // listing a crawler or the launcher reads.
  draft: boolean
  updated?: string
  body: string
}

export const dossierPath = ({ slug }: { slug: string }) => `/dossiers/${slug}`

const toDossier = (slug: string, raw: string): Dossier => {
  const { data, body } = parseFrontmatter(raw)
  const date = (data.date as string) ?? ""
  return {
    slug,
    title: (data.title as string) ?? slug,
    description: (data.description as string) ?? "",
    date,
    dataAsOf: dataAsOf((data.dataAsOf as string) || date),
    draft: data.draft === true,
    updated: data.updated as string | undefined,
    body,
  }
}

export const getAllDossiers = async (): Promise<Dossier[]> => {
  const files = await readdir(CONTENT_DIR).catch(() => [] as string[])
  const dossiers = await Promise.all(
    files
      .filter((file) => file.endsWith(".md"))
      .map(async (file) =>
        toDossier(
          file.replace(/\.md$/, ""),
          await readFile(join(CONTENT_DIR, file), "utf8"),
        ),
      ),
  )
  return dossiers.sort((a, b) => b.date.localeCompare(a.date))
}

export const getDossier = async (slug: string): Promise<Dossier | null> => {
  const raw = await readFile(join(CONTENT_DIR, `${slug}.md`), "utf8").catch(
    () => null,
  )
  return raw ? toDossier(slug, raw) : null
}

export type Heading = { id: string; text: string }

// Records every h2 once the ids are on, for the rail. Read from the tree the
// reader gets, so the rail cannot drift from the page.
const rehypeHeadings = (into: Heading[]) => () => (tree: HastNode) => {
  const walk = (node: HastNode) => {
    for (const child of node.children ?? []) {
      if (child.type === "element" && child.tagName === "h2") {
        const id = child.properties?.id
        if (typeof id === "string") into.push({ id, text: hastText(child).trim() })
      }
      walk(child)
    }
  }
  walk(tree)
}

export const renderDossier = async (
  markdown: string,
  components: Partial<Components> = {},
): Promise<{ node: ReactNode; headings: Heading[] }> => {
  const headings: Heading[] = []
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    // Footnotes gather at the end under one numbered heading. The default
    // label is visually hidden; here it is the last section of the piece.
    .use(remarkRehype, {
      footnoteLabel: "Sources and method",
      footnoteLabelTagName: "h2",
      footnoteLabelProperties: {},
      footnoteBackLabel: "Back to the text",
    })
    .use(rehypeSlug)
    .use(rehypeHeadings(headings))
    .use(rehypeChart)
    .use(rehypeBlogMermaid)
    .use(rehypeVideo)
    .use(rehypeShiki, {
      theme: SHIKI_THEME,
      transformers: [diffTransformer],
    })
    .use(rehypeReact, { Fragment, jsx, jsxs, components })
    .process(markdown)

  return { node: file.result as ReactNode, headings }
}
