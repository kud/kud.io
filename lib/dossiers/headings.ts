// The sections of a dossier, for the rail ("On this page"). A section is an h1
// or an h2: a Notion body writes its sections as "# Heading", the footnotes
// gather under an h2, and the page numbers every one of them (the blog's
// counter, on .body h2, where an h1 is drawn as an h2). Collecting only h2
// left the first section out of the rail and shifted every number after it.
import { hastText, type HastNode } from "../rehype-video.ts"

export type Heading = { id: string; text: string }

// Records every section heading once the ids are on, from the tree the reader
// gets, so the rail cannot drift from the page.
export const rehypeHeadings = (into: Heading[]) => () => (tree: HastNode) => {
  const walk = (node: HastNode) => {
    for (const child of node.children ?? []) {
      if (child.type === "element" && (child.tagName === "h1" || child.tagName === "h2")) {
        const id = child.properties?.id
        if (typeof id === "string") into.push({ id, text: hastText(child).trim() })
      }
      walk(child)
    }
  }
  walk(tree)
}
