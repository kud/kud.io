import { defineConfig } from "fumadocs-mdx/config"
import { createShikiHighlighter } from "fumadocs-core/highlight/shiki"
import {
  rehypeCodeDefaultOptions,
  rehypeCodeFromHighlighter,
  transformerTab,
} from "fumadocs-core/mdx-plugins/rehype-code.core"
import type { ShikiTransformer } from "shiki"
import { createHighlighter, createJavaScriptRegexEngine } from "shiki"
import rehypeRaw from "rehype-raw"
import { duskDay } from "./lib/code-themes"
// Code is Erwann's own November theme (kud/november-vscode, MIT), as in his
// editor, with comments and parameters lifted to clear 4.5:1 on its ground,
// minus its editor-only italics (lib/themes/november.ts).
import { november } from "./lib/themes/november.ts"
import {
  remarkStripHeadingEmoji,
  remarkStripReadmeHero,
} from "./lib/remark-readme"
import { rehypeVideo } from "./lib/rehype-video"

// READMEs frequently build their logo/hero with raw HTML (<div align="center">
// <img>); rehype-raw re-parses that embedded HTML so it renders instead of
// being stripped. `passThrough` keeps MDX's own nodes intact (rehype-raw
// otherwise errors on them).
const MDX_NODES = [
  "mdxjsEsm",
  "mdxFlowExpression",
  "mdxJsxFlowElement",
  "mdxJsxTextElement",
  "mdxTextExpression",
]

// Fumadocs highlights with Highlights by default, which reads neither TextMate
// themes nor TextMate grammars. Both themes here are TextMate, so code blocks
// go through Shiki, with the regex engine and options Fumadocs used before.
const highlightWithShiki = ({
  transformers,
}: {
  transformers: ShikiTransformer[]
}) =>
  createShikiHighlighter(
    () =>
      createHighlighter({
        langs: [],
        themes: [],
        engine: createJavaScriptRegexEngine(),
      }),
    {
      themes: { light: duskDay, dark: november },
      defaultColor: false,
      // Docs are synced from 30+ community repos, so a fence may carry a
      // language Shiki has no grammar for (e.g. ```sudoers). Without a fallback
      // that's a hard build error; fall back to plain text so one stray tag
      // can't fail the whole static build.
      fallbackLanguage: "text",
      transformers,
    },
  )

const codeOptions = rehypeCodeDefaultOptions()

export default defineConfig({
  mdxOptions: {
    // Remote README images (raw.githubusercontent.com, shields.io) would be
    // fetched at build time just to read their size, and GitHub rate-limits
    // Vercel's build network: one 429 failed the whole build. Our <img> is a
    // plain element (components/mdx.tsx), so it needs no width/height; local
    // images are still sized.
    remarkImageOptions: { external: false },
    // Replaced by the Shiki plugin below.
    rehypeCodeOptions: false,
    // Ahead of fumadocs' own remark plugins, so the table of contents reads
    // the headings already cleaned.
    remarkPlugins: (plugins) => [
      remarkStripHeadingEmoji,
      remarkStripReadmeHero,
      ...plugins,
    ],
    rehypePlugins: (plugins) => [
      [rehypeRaw, { passThrough: MDX_NODES }],
      [
        rehypeCodeFromHighlighter,
        highlightWithShiki,
        {
          ...codeOptions,
          transformers: [...(codeOptions.transformers ?? []), transformerTab()],
        },
      ],
      ...plugins,
      // A README video (a bare GitHub attachment URL on its own line) plays
      // here as it does on GitHub; lib/rehype-video.ts has the shapes.
      rehypeVideo,
    ],
  },
})
