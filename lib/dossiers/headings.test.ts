import { describe, it } from "node:test"
import assert from "node:assert/strict"
import remarkGfm from "remark-gfm"
import remarkParse from "remark-parse"
import remarkRehype from "remark-rehype"
import rehypeSlug from "rehype-slug"
import { unified } from "unified"
import { rehypeHeadings, type Heading } from "./headings.ts"

const sections = async (markdown: string) => {
  const found: Heading[] = []
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { footnoteLabel: "Sources and method", footnoteLabelTagName: "h2", footnoteLabelProperties: {} })
    .use(rehypeSlug)
    .use(rehypeHeadings(found))
  await processor.run(processor.parse(markdown))
  return found
}

describe("the rail's sections", () => {
  it("lists a section written as h1 as well as one written as h2, in page order", async () => {
    const found = await sections("# The trigger\n\ntext[^1]\n\n## World context\n\n## The verdict\n\n[^1]: a note\n")
    assert.deepEqual(found.map((heading) => heading.text), [
      "The trigger",
      "World context",
      "The verdict",
      "Sources and method",
    ])
  })

  it("carries each heading's id, so a rail link lands on it", async () => {
    const [first] = await sections("# The trigger: London is slow\n")
    assert.deepEqual(first, { id: "the-trigger-london-is-slow", text: "The trigger: London is slow" })
  })

  it("leaves h3 and below to the page", async () => {
    const found = await sections("# One\n\n### Not a section\n")
    assert.deepEqual(found.map((heading) => heading.text), ["One"])
  })

  it("matches the placeholder dossier's own sections, so the numbering cannot drift", async () => {
    const { readFileSync } = await import("node:fs")
    const body = readFileSync("content/dossiers/waste-collection.md", "utf8").replace(/^---[\s\S]*?---\n/, "")
    const found = await sections(body)
    const written = [...body.matchAll(/^#{1,2} (.+)$/gm)].map((match) => match[1])
    assert.deepEqual(found.slice(0, written.length).map((heading) => heading.text), written)
    assert.equal(found.length, written.length + 1, "plus the closing Sources and method")
  })
})
