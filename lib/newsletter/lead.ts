import type { Element, ElementContent, Root, RootContent } from "hast"

export type Lead = "label" | "runin"

const isBlank = (node: ElementContent) =>
  node.type === "text" && node.value.trim() === ""

// A paragraph that opens on a bold label is a lead-in: `**Le concept**` alone
// in its paragraph (the form editions used until 2026-11-18) or opening it,
// with the text on the same line (the form since 2026-11-19). The two need
// different styling, and CSS cannot tell them apart: `:only-child` ignores
// text nodes, so it reads both as a lone label.
export const leadOf = (paragraph: Element): Lead | undefined => {
  const children = paragraph.children.filter((child) => !isBlank(child))
  const [first] = children
  if (first?.type !== "element" || first.tagName !== "strong") return undefined
  return children.length === 1 ? "label" : "runin"
}

// Only depth paragraphs render the bold lead as a separate heading. Remove
// its optional separator without touching ordinary inline lead-ins or body text.
const stripSeparator = (paragraph: Element) => {
  const index = paragraph.children.findIndex((child) => !isBlank(child))
  const next = paragraph.children[index + 1]
  if (next?.type === "text") {
    next.value = next.value.replace(/^\s*:\s*/, "")
    if (!next.value) paragraph.children.splice(index + 1, 1)
  }
}

const mark = (node: Root | RootContent, blockLeads: boolean) => {
  if (node.type !== "root" && node.type !== "element") return
  if (node.type === "element" && node.tagName === "p") {
    const lead = leadOf(node)
    if (lead === "runin" && blockLeads) stripSeparator(node)
    if (lead) node.properties = { ...node.properties, dataLead: lead }
    return
  }
  node.children.forEach((child) => mark(child, blockLeads))
}

// Marks each lead-in paragraph `data-lead="label"` or `data-lead="runin"`.
export const rehypeLead = (options: { blockLeads?: boolean } = {}) => (tree: Root) => {
  mark(tree, options.blockLeads ?? false)
}
