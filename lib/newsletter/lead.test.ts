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
