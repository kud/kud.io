// The pure rules by which sync-notion.js splits the one Blog database into the
// blog and the dossiers, and carries the two things Notion cannot express
// natively (a chart, a footnote) through to Markdown. Kept apart from the sync
// script so node --test can run them without a Notion token.

// `Kind` is a select with Blog and Dossier. Only Dossier leaves the blog: an
// empty or unknown Kind is a blog post, so a forgotten value never hides a post
// (decided on kud/kud.io#50).
export const kindOf = (page) =>
  page?.properties?.Kind?.select?.name === "Dossier" ? "dossier" : "blog"

// A chart in Notion is a code block whose whole text is one line,
// `chart <dossier>/<chart-id>`: Notion's code block has a language menu and no
// room for the info string a Markdown fence carries, so the fence is rebuilt
// here. Anything else stays a code block.
const CHART_LINE = /^chart\s+([a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*)$/

export const chartFence = (code) => {
  const match = CHART_LINE.exec(code.trim())
  return match ? `\`\`\`chart ${match[1]}\n\`\`\`` : null
}

// The shared rich-text escaper turns `[^1]` into `\[^1\]`, so a footnote typed
// in Notion would arrive as literal brackets. A footnote marker or definition is
// restored, and nothing else: an ordinary escaped bracket is left alone.
export const restoreFootnotes = (markdown) =>
  markdown
    .replace(/^\\\[\^([\w-]+)\\\]:/gm, "[^$1]:")
    .replace(/\\\[\^([\w-]+)\\\]/g, "[^$1]")
