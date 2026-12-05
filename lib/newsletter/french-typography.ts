// Render-time French punctuation. Never rewrite the canonical Notion edition.
const NARROW = "\u202f"
const NBSP = "\u00a0"

/** Use non-breaking spaces in French prose without changing dates and URLs. */
export const frenchTypography = (text: string): string =>
  text
    .replace(/«[ \t\u00a0\u202f]*/gu, `«${NARROW}`)
    .replace(/[ \t\u00a0\u202f]*»/gu, `${NARROW}»`)
    .replace(
      /([^\s\u00a0\u202f:;!?])[ \t\u00a0\u202f]*([:;!?])/gu,
      (match, before: string, mark: string, position: number, input: string) => {
        // 18:30 is a time, and https:// starts a protocol.
        if (mark === ":" && /\d/u.test(before) && /^\d/u.test(input.slice(position + match.length)))
          return match
        if (mark === ":" && input.slice(position + match.length).startsWith("//"))
          return match
        return before + (mark === ":" ? NBSP : NARROW) + mark
      },
    )

// A tiny structural HAST walk, without touching code blocks or link targets.
export type TypographyNode = {
  type: string
  tagName?: string
  value?: string
  children?: TypographyNode[]
}

const excluded = new Set(["a", "code", "pre", "kbd", "samp", "script", "style"])

export const typographFrenchTree = (node: TypographyNode): void => {
  if (node.type === "element" && excluded.has(node.tagName ?? "")) return

  if (node.type === "text" && node.value !== undefined) {
    node.value = frenchTypography(node.value)
    return
  }

  const children = node.children
  if (!children) return

  for (let i = 0; i < children.length; i++) {
    const current = children[i]
    const preceding = children[i - 1]
    // **Question**: the colon is a sibling, outside the strong element.
    if (
      current.type === "text" &&
      preceding?.type === "element" &&
      ["strong", "em"].includes(preceding.tagName ?? "") &&
      current.value
    ) {
      current.value = current.value.replace(
        /^[ \t\u00a0\u202f]*([:;!?])/u,
        (_match, mark: string) => (mark === ":" ? NBSP : NARROW) + mark,
      )
    }
    typographFrenchTree(current)
  }
}
