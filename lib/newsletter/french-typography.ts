// Render-time French punctuation. Never rewrite the canonical Notion edition.
const NARROW = "\u202f"
const NBSP = "\u00a0"

// What may follow a mark that ends a word: a space, a closing mark, another
// ! or ?, or nothing. Anything else means the mark sits inside a token (18:30,
// https://…, a?b=1, TL;DR, std::vector), which is left as written.
const ENDS_WORD = /^(?:$|[\s\u00a0\u202f»)\]"”’'….,!?])/u

// A closed list: a number followed by any short word is far too often prose
// (3 mois, 5 hommes). The look-ahead keeps elisions apart (les 3 m'ont dit).
const UNIT =
  /(\d)[ \t]+((?:%|‰|[kM]?[€$£]|Md[€$]|°[CF]?|[kMGT]o|[kMG]?Hz|[kMGT]?Wh?|[mck]?m[²³]?|[mk]?g|[mc]?[lL]|m?s|min|h|px|ppm)(?:\/[a-z]+)?)(?![\p{L}\p{N}'’])/gu

// The minutes of a time: 11 h 18.
const MINUTES = /(\d[ \t\u00a0\u202f]h)[ \t]+(\d{2})(?!\d)/gu

/** Use non-breaking spaces in French prose without changing times, URLs and other tokens. */
export const frenchTypography = (text: string): string =>
  text
    // Guillemets take a full space, the marks ; ! ? a narrow one: at text size
    // the narrow space leaves « and » touching the word they enclose.
    .replace(/«[ \t\u00a0\u202f]*/gu, `«${NBSP}`)
    .replace(/[ \t\u00a0\u202f]*»/gu, `${NBSP}»`)
    .replace(
      /([^\s\u00a0\u202f:;!?])[ \t\u00a0\u202f]*([:;!?])/gu,
      (match, before: string, mark: string, position: number, input: string) => {
        if (!ENDS_WORD.test(input.slice(position + match.length))) return match
        return before + (mark === ":" ? NBSP : NARROW) + mark
      },
    )
    // 90 % and 48 Go stay whole: a line never starts with the unit.
    .replace(UNIT, `$1${NBSP}$2`)
    .replace(MINUTES, `$1${NBSP}$2`)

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
