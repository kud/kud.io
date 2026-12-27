---
title: Parity
---

Generated from `implementations.json` (spec 0.6.0) by `npm run parity`. Edit the JSON, never this file.

Spec status: a version (`v0.2.0`) means a full spec and cases; `planned` is shared vocabulary waiting for its spec; `kind-specific` is documented but not required of every implementation; `deprecated` should go. Accessibility lists each kit's known gaps against [`foundations/accessibility.md`](https://github.com/kud/cli-design-system/blob/HEAD/foundations/accessibility.md); `not audited` means nobody has checked yet.

## Feedback

| Component | Spec | shui | ink-ui | Divergence | Accessibility |
| --- | --- | --- | --- | --- | --- |
| status message | planned | `shui message <type>`, `shui success\|error\|warning\|info`, `shui muted` | `StatusMessage` | Same shape, different colours (shui hard-codes ANSI 32/31/33/36). | shui: 16-colour codes follow the user theme, so its hue is unknown; the glyph and word must carry the state. |
| badge | planned | `shui badge` | `Badge` | Colour drift as for status message. | shui: as for status message. |
| pill | v0.4.1 | `shui pill` | `Pill` | shui 1.18.1 and ink-ui 0.50.1 pass the v0.4.1 cases: every fill by role, black ink on all seven at the fixed index 16. ink-ui adds soft, outline and tonal tones; shui adds aliases (primary, major, minor, patch, danger, done) and raw 0–255 fills. | Spec: every ink reaches 4.5:1 on its fill, no waiver, at fixed indices themes can't repaint. Both kits draw black ink as 16 and white as 231 at 256 colours. |
| banner | planned | `shui banner` | `Banner` |  | not audited |
| alert (boxed, with a body) | planned | missing | `Alert` | Belongs in the shared vocabulary. | not audited |
| toast | kind-specific | missing | `Toast` (on `LayerHost`) | Full-screen only. | not audited |
| update banner | planned | missing | `UpdateBanner` |  | not audited |
| desktop notification | planned | missing | `notify` |  | not audited |
| error block (what, why, next command, raw cause) | planned | missing | missing | Hand-written everywhere today. | Neither kit: errors are hand-written, so wording and order vary per tool. |
| receipt (what changed, what's left, next command) | planned | partial: `shui timeline end`, `shui screen` leave receipt | partial: timeline `end()` | No standalone component on either side. | not audited |

## Layout

| Component | Spec | shui | ink-ui | Divergence | Accessibility |
| --- | --- | --- | --- | --- | --- |
| heading tiers | planned | `shui section\|subtitle\|subsection`, `shui title*` | `Header` | ink-ui's Header is a screen header, not three inline tiers. | not audited |
| divider, spacer | planned | `shui divider\|hr\|spacer\|fence` | `Divider`, `Spacer` | shui's fence has no ink-ui counterpart. | not audited |
| box, panel | planned | `shui box` | `Panel` |  | not audited |
| record card | planned | `shui headline\|lead\|fields` | `Card` | shui's card is richer: headline with live spinner, lead, pills. | not audited |
| full-screen page | kind-specific | `shui screen` | `Page` | Both leave a receipt on exit. | not audited |
| tabs | planned | `shui tabs` | `Tabs`, `useTabs` |  | not audited |
| columns | planned | partial: column markup inside `shui multiselect` | `Columns` | shui has no general columns layout. | not audited |
| scroll view | kind-specific | missing | `ScrollView` |  | not audited |
| layers, modal | kind-specific | missing | `LayerHost`, `Layer` |  | not audited |
| key hints footer, key legend | planned | partial: inside the picker only | `FooterHints`, `KeyHelp`, `KeyLegend` |  | not audited |
| help, usage | planned | `shui usage` (byte-pinned fixtures) | missing | Its fixtures move here next. | not audited |

## Data

| Component | Spec | shui | ink-ui | Divergence | Accessibility |
| --- | --- | --- | --- | --- | --- |
| table | planned | `shui table` | `Table`, `useTable` |  | not audited |
| row | planned | `shui row` | `SelectableRow` |  | not audited |
| key-value fields | planned | `shui fields` | `KeyValue` | Next after pill. | not audited |
| ordered and unordered list | planned | missing | `OrderedList`, `UnorderedList` |  | not audited |
| progress bar | planned | `shui progress` | `ProgressBar` |  | not audited |
| meter | planned | missing | `Meter` |  | not audited |
| hyperlink (OSC 8) | planned | `shui hyperlink`, `shui print-link` | `Link`, `hyperlink` |  | not audited |
| tree | planned | missing | missing | Glyphs already in `glyph-roles.json`. | not audited |
| diff | planned | missing | missing |  | not audited |
| sparkline | planned | missing | missing |  | not audited |

## Input

| Component | Spec | shui | ink-ui | Divergence | Accessibility |
| --- | --- | --- | --- | --- | --- |
| confirm | planned | `shui confirm` | `ConfirmInput` |  | not audited |
| text input | planned | `shui input` | `TextInput` |  | not audited |
| password | planned | `shui password` | `PasswordInput` |  | not audited |
| email input | planned | missing | `EmailInput` |  | not audited |
| single choice | planned | `shui select`, `shui radio` | `Select` |  | not audited |
| multiple choice | planned | `shui multiselect` | `MultiSelect` |  | not audited |
| grouped picker with detail pane | kind-specific | `shui multiselect` (grouped, full screen) | missing | shui has the deepest version. | not audited |
| command palette | v0.6.0 | missing | `CommandPalette`, `fuzzyFilter` | Full screen only. ink-ui paints its greys with the faint attribute rather than the muted and dim roles. | Spec: a match is underlined and bold, never a tint alone; the cursor row carries the pointer and bold. Under NO_COLOR no cell is marked and the order carries the match. |
| filter bar | kind-specific | missing | `FilterBar` |  | not audited |
| switch, toggle | planned | missing | `Switch`, `Toggle`, `ToggleSwitch` |  | not audited |

## Motion

| Component | Spec | shui | ink-ui | Divergence | Accessibility |
| --- | --- | --- | --- | --- | --- |
| spinner | planned | `shui spinner`, `shui loader` | `Spinner` | shui hand-types its frames; ink-ui takes them from a library. | shui: ignores NO_MOTION and has no non-TTY check. |
| timeline | planned | `shui timeline` | `createTimeline` | Shared fixtures exist; ink-ui lacks secret, plan and pending rows. Moves here next. | shui: its spinner ignores NO_MOTION. |
| task steps | planned | `shui task-start\|task-done`, step counter | missing | Overlaps the timeline; candidate for retirement. | not audited |
| skeleton rows | planned | missing | `SkeletonBar`, `SkeletonRows` |  | not audited |
| loading screen | kind-specific | missing | `LoadingScreen` |  | not audited |
| terminal tab progress (OSC 9;4) | planned | inside `progress`, `spinner`, `timeline` | `useTerminalProgress` (not exported) |  | not audited |
| synchronised output | planned | missing | built into the renderer |  | not audited |
| motion policy (NO_MOTION, screen reader) | planned | missing | built in | shui ignores NO_MOTION. | shui: missing. |
| typewriter, fade-in | deprecated | `shui typewriter\|fade-in` | missing | Break principle 4. | Motion as decoration, with no reduced-motion path. |
