---
title: "glyphs"
description: "Multi-language source of truth for terminal glyphs — Nerd Font codepoints and unicode fallbacks, typed and escape-safe"
hasDocs: true
---

## Features

- **One source, many outputs** — a single `glyphs.json` (`name → { nerd, unicode?, emoji? }`) generates every language binding, so no project hand-maps codepoints again.
- **Escapes by construction** — codepoints are always emitted as normalised escapes (`\u{XXXX}` in TypeScript, `$'\U0000XXXX'` in zsh), never as raw Private-Use-Area bytes that are invisible in editors and mangle in diffs.
- **Typed TypeScript API** — a `glyphs` record, a `glyph(name, variant?)` lookup with a `GlyphName` union that rejects typos at compile time, and a `Variant` type (`"nerd" | "unicode" | "emoji"`).
- **Consumer-agnostic zsh rendering** — `renderZsh({ prefix, variant, names })` emits `$prefix_NAME=...` assignments under whatever namespace the caller wants. The library names no specific consumer.
- **Multi-scalar emoji handled correctly** — emoji values are literal strings that may be grapheme clusters (`⚠️` = U+26A0 U+FE0F), stored and escaped as a sequence rather than a single codepoint.

## Install

```sh
npm install @kud/glyphs
```

## Usage

## Demo

Every glyph, rendered: **[kud.io/projects/glyphs/demo](https://kud.io/projects/glyphs/demo)**.
Each card shows the Nerd Font, Unicode and emoji variants side by side, with
their codepoints and one-click copy of the JavaScript (`\u{F00C}`) and zsh
(`$'\U0000F00C'`) escapes. A switcher narrows the view to one variant, and a
terminal strip shows the state vocabulary in its `colors.json` colours.

<p align="center">
  <img src="https://raw.githubusercontent.com/kud/glyphs/HEAD/assets/demo-1280.png" alt="The glyphs catalogue at desktop width: a terminal preview of the states, the colour tokens, and glyph cards" width="720" />
  <img src="https://raw.githubusercontent.com/kud/glyphs/HEAD/assets/demo-400.png" alt="The glyphs catalogue at phone width" width="220" />
</p>

The page is generated from `glyphs.json` and `colors.json` at build time, so it
never drifts from the data (a test checks that every glyph is listed). It
bundles [Symbols Nerd Font Mono](https://github.com/ryanoasis/nerd-fonts) so
the Private-Use-Area glyphs render without a local Nerd Font.

```sh
npm run demo          # dev server with live reload on glyphs.json / colors.json
npm run demo:build    # static build into demo/dist, served under /projects/glyphs/demo
npm run demo:screenshots  # rebuild, then regenerate assets/demo-1280.png and demo-400.png (needs Chrome)
```
