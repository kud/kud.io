---
title: "cli-design-system"
description: "A CLI design system: principles, tokens and conformance cases that terminal UI kits implement"
hasDocs: true
---

## What it is

A specification, not a library. It holds the principles, the tokens and the expected output that terminal UI kits implement, each in its own language and in its own way. Nothing here is loaded at runtime and no kit depends on it.

Two implementations today:

| Kit                                          | Language        | Spec version |
| -------------------------------------------- | --------------- | ------------ |
| [shui](https://github.com/kud/shui)          | Zsh             | in progress  |
| [@kud/ink-ui](https://github.com/kud/ink-ui) | TypeScript, Ink | in progress  |

Any other toolkit can join by copying the cases and passing them.

## Features

- **Principles** — nine rules with a do and a don't each, from "the plain text is the design" to "accessible by default"
- **Accessibility** — contrast, colour independence, plain output, motion, keyboard, layout and language, checked where they can be
- **Tokens as values** — colour roles at every depth (truecolour, 256, 16, none), ink, emphasis, spacing, widths, casing, motion and performance budgets, as plain JSON
- **Glyph roles** — which glyph each role draws, by name in [@kud/glyphs](https://github.com/kud/glyphs), which stays the one place glyphs are drawn
- **Component specs** — purpose, anatomy, states, degradation and do/don't, starting with `pill`
- **Conformance cases** — the expected plain text first, styled runs second, compared as cells rather than escape bytes
- **Patterns** — components composed into screens and flows for one job (guided flow, status report, error with recovery, picker, receipt), as ordered plain and styled frames
- **Parity matrix** — every component, its counterpart in each kit, where they diverge and their accessibility gaps
- **Its own checks** — cases and frames parse, glyph roles exist, no two states print the same plain text, success and error stay apart in lightness, text roles meet 4.5:1 contrast, every pattern composes known components

## Layout

```
principles.md                 the nine principles
foundations/system.md         the four layers, the interaction model, the states, the frame rules
foundations/accessibility.md  what accessible means here, and what the checks enforce
foundations/tokens.json       colour roles, ink, states, emphasis, spacing, widths, casing, motion, performance
foundations/glyph-roles.json  role → glyph name in @kud/glyphs
components/<name>/spec.md     the component, in words
components/<name>/cases/      <case>.md (input), <case>.80.txt (plain), <case>.80.styled.txt (styled runs)
patterns/<name>/pattern.md    a pattern: intent, components, frames, states, keyboard, degradation
patterns/<name>/frames/       ordered whole-screen frames, <frame>.80.txt and <frame>.80.styled.txt
implementations.json          each kit, the spec version it conforms to, its known gaps, the parity matrix
docs/parity.mdx               the parity matrix, generated
docs/styled-runs.mdx          the notation styled cases use
CONTRIBUTING.md               the checklist for writing a command that follows the spec
```

## Spec first

This repository is the base and the kits interpret it, never the other way round. Any new kit component, or new variant or behaviour of an existing one, starts here as a spec, its cases and an `implementations.json` entry, tagged; a kit implements it afterwards, against that tag. See [CONTRIBUTING.md](https://github.com/kud/cli-design-system/blob/feat/showcase-page/CONTRIBUTING.md).

## Implementing the spec

1. Copy `foundations/tokens.json` and the cases of the components you implement, at a tag, into your own tests. A small sync script is enough; never fetch at test time.
2. Record the tag you copied in one place.
3. Render each case with the input from its front-matter and compare with `<case>.80.txt` byte for byte. If you also check styled cases, decode your output into [styled runs](https://github.com/kud/cli-design-system/blob/feat/showcase-page/docs/styled-runs.mdx) and compare strings.
4. Your build going red then always means "this kit no longer matches the version it says it implements", never "the spec moved".

## Development

```sh
npm install
npm test          # spec checks
npm run parity    # regenerate docs/parity.mdx from implementations.json
```

## Licence

MIT
