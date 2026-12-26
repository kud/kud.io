import { describe, it } from "node:test"
import assert from "node:assert/strict"
import type { Element, Root } from "hast"
import remarkParse from "remark-parse"
import remarkRehype from "remark-rehype"
import { unified } from "unified"
import { rehypeLead } from "./lead.ts"

const leads = (markdown: string) => {
  const processor = unified().use(remarkParse).use(remarkRehype).use(rehypeLead)
  const tree = processor.runSync(processor.parse(markdown)) as Root
  const found: (string | undefined)[] = []
  const walk = (node: Root | Element) => {
    for (const child of node.children) {
      if (child.type !== "element") continue
      if (child.tagName === "p") found.push(child.properties.dataLead as string)
      else walk(child)
    }
  }
  walk(tree)
  return found
}

describe("lead-in paragraphs", () => {
  it("marks a label alone in its paragraph", () => {
    assert.deepEqual(leads("**Le concept**\n\nUn jour-lumière est une distance."), [
      "label",
      undefined,
    ])
  })

  it("marks a label that opens its paragraph", () => {
    assert.deepEqual(leads("**Le concept** Il n’existe pas de définition."), [
      "runin",
    ])
  })

  it("leaves a paragraph with bold later in the text alone", () => {
    assert.deepEqual(leads("Le texte **ne fixe** aucun chiffre."), [undefined])
  })

  it("reaches quoted paragraphs, not tight list items", () => {
    assert.deepEqual(leads("- **1977** · Lancement.\n\n> **Note** cité."), [
      "runin",
    ])
  })
})

const paragraphChildren = (markdown: string, blockLeads: boolean) => {
  const processor = unified().use(remarkParse).use(remarkRehype)
    .use(rehypeLead, { blockLeads })
  const tree = processor.runSync(processor.parse(markdown)) as Root
  return (tree.children[0] as Element).children
}

describe("block lead separators", () => {
  it("removes the French separator, including non-breaking spaces", () => {
    for (const space of [" ", "\u00a0", "\u202f"]) {
      const [, body] = paragraphChildren(
        `**Pour aller plus loin**${space}: l’article est disponible : ici.`,
        true,
      )
      assert.equal(body.type === "text" && body.value, "l’article est disponible : ici.")
    }
  })

  it("removes the English separator before a link", () => {
    const children = paragraphChildren("**Further reading**: [Read more](https://example.com)", true)
    assert.equal(children.length, 2)
    assert.equal((children[1] as Element).tagName, "a")
  })

  it("preserves an inline separator outside depth", () => {
    const [, body] = paragraphChildren("**Further reading**: Read more.", false)
    assert.equal(body.type === "text" && body.value, ": Read more.")
  })

  it("preserves body punctuation when there is no separator", () => {
    const [, body] = paragraphChildren("**Le concept** Une idée : un exemple.", true)
    assert.equal(body.type === "text" && body.value, " Une idée : un exemple.")
  })
})
