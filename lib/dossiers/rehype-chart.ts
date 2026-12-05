// A ```chart <dossier>/<chart-id> or ```illustration <dossier>/<id> fence becomes
// a finished <figure> at build time: the same trick as the blog's Mermaid fence,
// but drawn here, on the server, to inline SVG, so no figure code ever reaches
// the browser. It must run before the code highlighter, which would otherwise
// take the fence for text.
import { fromHtml } from "hast-util-from-html"
import { buildChart } from "./charts/index.ts"
import { figureHtml } from "./figure.ts"
import { buildIllustration } from "./illustrations/index.ts"
import { illustrationHtml } from "./illustrations/figure.ts"
import { hastText, type HastNode } from "../rehype-video.ts"

type Fence = HastNode & { data?: { meta?: string } }
type Kind = "chart" | "illustration"

const fenceOf = (pre: HastNode): { kind: Kind; id: string } | undefined => {
  if (pre.type !== "element" || pre.tagName !== "pre") return undefined
  const code = pre.children?.find(
    (child) => child.type === "element" && child.tagName === "code",
  ) as Fence | undefined
  const classes = code?.properties?.className
  if (!code || !Array.isArray(classes)) return undefined
  const kind = (["chart", "illustration"] as const).find((name) => classes.includes(`language-${name}`))
  if (!kind) return undefined
  // mdast keeps what follows the language on the fence line as meta; a fence
  // written ```chart on one line and the id inside is accepted too.
  return { kind, id: (code.data?.meta ?? hastText(code)).trim() }
}

export const rehypeChart = () => async (tree: HastNode) => {
  const jobs: Promise<void>[] = []
  // The shared <defs> go before the first illustration in the page, once.
  let defs = true

  const walk = (node: HastNode) => {
    const children = node.children
    if (!children) return
    for (const child of [...children]) {
      const fence = fenceOf(child)
      if (fence === undefined) {
        walk(child)
        continue
      }
      const html =
        fence.kind === "chart"
          ? buildChart(fence.id).then(figureHtml)
          : (() => {
              const first = defs
              defs = false
              return buildIllustration(fence.id).then((built) => illustrationHtml(built, { defs: first }))
            })()
      jobs.push(
        html.then((markup) => {
          const fragment = fromHtml(markup, { fragment: true })
          // Found by identity at the moment it resolves, so a sibling that
          // resolved first and changed the array's length cannot misplace it.
          children.splice(children.indexOf(child), 1, ...(fragment.children as HastNode[]))
        }),
      )
    }
  }
  walk(tree)
  await Promise.all(jobs)
}
