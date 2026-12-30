---
title: "ink-ui"
description: "🧱 Opinionated design system for Ink CLIs — pre-styled components and tokens for consistent TUIs"
hasDocs: true
---

## Features

- **Ready-made components**, pre-styled and ready to drop in:
  - **Inputs** — `TextInput`, `EmailInput` (domain completion), `PasswordInput` (secure input by default, or masked), `ConfirmInput`
  - **Lists** — `UnorderedList`, `OrderedList` (both nestable), `Table` (sortable, selectable, virtualised to ten thousand rows with `useTable`, plus a `statusColumn` helper)
  - **Selection & navigation** — `Select`, `MultiSelect`, `Tabs`, `Switch`, `Toggle`, `SelectableRow`
  - **Status & feedback** — `Spinner`, `ProgressBar`, `Meter`, `SkeletonBar`, `SkeletonRows`, `StatusMessage`, `Alert`, `Badge`, `Toast`
  - **Layout & chrome** — `Banner`, `Header`, `Panel` (bordered pane, optional focus state), `Card` (six-line status card), `Columns`, `FooterHints`, `KeyValue`, `LoadingScreen`, `ScrollView`, `Divider`, `Link`
  - **Focus & layers** — `FocusScope`, `FocusRing`, `LayerHost`, `Layer` (modal, overlay, popover), `KeyHelp` (footer and `?` legend)
- **One `--help` shape** — `renderHelp()` prints a command's help as a string, byte for byte what `shui usage` prints for zsh, and `helpFromCommander()` maps a commander program onto it
- **Behaviour hooks** — `useTabs`, `useListCursor` and `useTable` own the keyboard state that every consumer used to hand-roll, so Tab/Shift+Tab and arrow/vim navigation behave the same everywhere
- **Full [@inkjs/ui](https://github.com/vadimdemedes/ink-ui) parity** — every upstream component has an equivalent, plus a dozen more the design system adds on top
- **Colourblind-safe by design** — state is signalled by shape, case, and glyph, never colour alone
- **Themed to the terminal** — `probeTerminal()` and one `ThemeProvider` pick colour depth, light or dark, motion and an ASCII fallback, honouring `NO_COLOR` and reduced motion everywhere
- **Design tokens included** — a shared colour palette (`colors`) and spacing scale (`spacing`) to keep every screen consistent
- **Full TypeScript support** — ships compiled output with `.d.ts` declarations for every component and token type
- **ESM only, zero config** — no runtime bundling step; just import and render
- **Peer-dependency light** — only requires `ink ≥ 7` and `react ≥ 19`

## Install

```sh
npm install @kud/ink-ui
```

`ink` and `react` are peer dependencies and must be installed separately:

```sh
npm install ink react
```

### Building with an AI agent

The package ships `AGENTS.md` (a short on-demand pointer) and `docs/manual.md` (the full design-system manual covering the composition rules and house conventions that the type definitions cannot express — which components own the keyboard, what to compose for a given screen, and the traps). Point your agent at:

```
node_modules/@kud/ink-ui/AGENTS.md
```

## Usage

```tsx
import React from "react"
import { render } from "ink"
import { Banner, Header, Badge, Spinner, colors } from "@kud/ink-ui"

const App = () => (
  <>
    <Banner title="my-tool" subtitle="v1.0.0" />
    <Header subtitle="Synchronising files…">Status</Header>
    <Badge variant="success">done</Badge>
    <Spinner label="Loading…" />
  </>
)

render(<App />)
```

Inputs report their value through `onChange`/`onSubmit`, and lists nest with a shape-distinct marker per level:

```tsx
import { Text } from "ink"
import { EmailInput, PasswordInput, UnorderedList } from "@kud/ink-ui"

const SignUp = () => (
  <>
    <EmailInput placeholder="you@example.com" onSubmit={setEmail} />
    <PasswordInput placeholder="Password" onSubmit={setPassword} />
    <UnorderedList>
      <UnorderedList.Item>
        <Text>Choose a plan</Text>
        <UnorderedList>
          <UnorderedList.Item>
            <Text>Free</Text>
          </UnorderedList.Item>
          <UnorderedList.Item>
            <Text>Pro</Text>
          </UnorderedList.Item>
        </UnorderedList>
      </UnorderedList.Item>
    </UnorderedList>
  </>
)
```

Components stay presentational and controlled — they take `active`/`value` and render. The behaviour hooks supply the keyboard state to drive them, so the two compose without either forcing the other:

```tsx
import { Tabs, useTabs, useListCursor } from "@kud/ink-ui"

const items = [
  { value: "open", label: "Open", count: 3 },
  { value: "done", label: "Done" },
]

const Inbox = ({ rows }) => {
  const { active } = useTabs(items) // Tab or → forward, Shift+Tab or ← back, wraps
  const { cursor } = useListCursor(rows.length) // ↑/↓ and k/j, clamps at the ends
  return <Tabs active={active} items={items} />
}
```

Both take `{ isActive }` so a screen with several focus regions can gate them, and `useListCursor` takes `{ wrap }` for genuinely circular lists. `useTabs` wraps by default because a tab bar is a ring; `useListCursor` clamps because a list has ends.
