---
title: Parity
---

Generated from `implementations.json` (spec 0.9.0) by `npm run parity`. Edit the JSON, never this file.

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
| empty state | v0.8.0 | missing | `EmptyState` | Calm empty result with muted info glyph, bright answer, optional scope detail, and static hints. | Spec: distinct from errors (Alert); glyph and wording read without colour. |

## Layout

| Component | Spec | shui | ink-ui | Divergence | Accessibility |
| --- | --- | --- | --- | --- | --- |
| heading tiers | planned | `shui section\|subtitle\|subsection`, `shui title*` | `Header` | ink-ui's Header is a screen header, not three inline tiers. | not audited |
| divider, spacer | planned | `shui divider\|hr\|spacer\|fence` | `Divider`, `Spacer` | shui's fence has no ink-ui counterpart. | not audited |
| box, panel | planned | `shui box` | `Panel` |  | not audited |
| record card | planned | `shui headline\|lead\|fields` | `Card` | shui's card is richer: headline with live spinner, lead, pills. | not audited |
| full-screen page | kind-specific | `shui screen` | `Page` | Both leave a receipt on exit. | not audited |
| tabs | v0.7.0 | partial: `shui tabs`, the strip only | `Tabs`, `useTabs` | v0.7.0 specifies the collapsed form: the active tab between arrows, its place, and the hidden tabs that warn. ink-ui measures the strip and collapses; `shui tabs` does not. ink-ui also folds icon tabs first, which is kind-specific. | Spec: collapsed, a hidden tab's warning is a glyph and a number beside its label, never a colour alone; under NO_COLOR the active tab is told by the rule under it. |
| columns | planned | partial: column markup inside `shui multiselect` | `Columns` | shui has no general columns layout. | not audited |
| scroll view | kind-specific | missing | `ScrollView` |  | not audited |
| layers, modal | kind-specific | missing | `LayerHost`, `Layer` |  | not audited |
| key hints footer, key legend | planned | partial: inside the picker only | `FooterHints`, `KeyHelp`, `KeyLegend` |  | not audited |
| help, usage | v0.8.0 | `shui usage` | `Help`, `renderHelp`, `helpFromCommander` | v0.8.0 specifies the shared `--help` layout (`name · summary`, Usage, Commands, Options, Examples, See) with hanging-indent wrapping. | Spec: plain text keeps identical columns and separators (`·` -> `-` in ASCII) under NO_COLOR. |
| quote | v0.8.0 | missing | `Quote` | Fenced block with a repeating left border gutter (`┆`, `:` in ASCII) that survives line wrapping. | Spec: the gutter glyph carries the fence under NO_COLOR and ASCII. |
| grid | v0.8.0 | missing | `Grid` | Equal-width multi-column grid with responsive column reduction via `minColumnWidth`. | Spec: reading order and cell spacing hold under NO_COLOR and ASCII. |
| split pane | v0.8.0 | missing | `SplitPane` | Two-pane master/detail layout with configurable ratio and automatic vertical stack under 60 columns. | Spec: vertical or horizontal rule (`│`/`─`, `|`/`-` in ASCII) separates panes without relying on colour. |

## Data

| Component | Spec | shui | ink-ui | Divergence | Accessibility |
| --- | --- | --- | --- | --- | --- |
| table | planned | `shui table` | `Table`, `useTable` |  | not audited |
| row | v0.7.0 | `shui row` | missing | A streaming report row: tag, name, detail, and the fix on its own line. Wraps at a word with a hanging indent; under 60 columns the fix moves under the name. ink-ui's `SelectableRow` is a cursor row in a list, a different component. | Spec: the tag is a word or a state glyph, the colour only repeats it; nothing is cut, and a command to copy is never broken across lines. |
| key-value fields | planned | `shui fields` | `KeyValue` | Next after pill. | not audited |
| ordered and unordered list | planned | missing | `OrderedList`, `UnorderedList` |  | not audited |
| progress bar | planned | `shui progress` | `ProgressBar` |  | not audited |
| meter | planned | missing | `Meter` |  | not audited |
| hyperlink (OSC 8) | planned | `shui hyperlink`, `shui print-link` | `Link`, `hyperlink` |  | not audited |
| tree | v0.8.0 | missing | `Tree`, `flattenTree` | Box-drawing connectors in `dim` and `+N` folded branch count; ASCII connectors preserve alignment. | Spec: hierarchy and folded counts never rely on colour. |
| diff | v0.8.0 | missing | `Diff`, `parseDiff` | Unified diff with `+`/`-` gutter, optional old/new line numbers, and truncated lines so gutters stay straight. | Spec: `+`/`-` markers carry every change under NO_COLOR; `added`/`removed` hues only reinforce. |
| sparkline | planned | missing | missing |  | not audited |
| kv | v0.8.0 | `shui kv` | `KeyValue` | Aligned label/value summary pairs without colons; keys muted, values bright. | Spec: two-space alignment holds under NO_COLOR and ASCII. |
| list | v0.8.0 | `shui list` | `UnorderedList` | Indented summary list with optional state glyph and labelled count header; prints nothing when empty. | Spec: state glyph and label word read under NO_COLOR and SHUI_ICONS=none. |
| tally | v0.8.0 | `shui tally` | missing | Single-line end-of-run state count summary; drops zeros by default. | Spec: glyph, count, and word carry each state; comma-separated in ASCII. |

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
| confirm dialog | v0.8.0 | missing | `ConfirmDialog` | Modal confirmation layer built on `Layer` with Cancel focused by default on `tone="danger"`. | Spec: focused action is bracketed and bold, warning glyph reinforces danger tone, Esc always cancels. |

## Motion

| Component | Spec | shui | ink-ui | Divergence | Accessibility |
| --- | --- | --- | --- | --- | --- |
| spinner | planned | `shui spinner`, `shui loader` | `Spinner` | shui hand-types its frames; ink-ui takes them from a library. | shui: ignores NO_MOTION and has no non-TTY check. |
| timeline | v0.9.0 | `shui timeline` | `createTimeline` | Both kits implement the full contract (`start`, `step`, `skip`, `plan`, `note`, `raw`, `confirm`, `secret`, `end`, `id:Label`, pending tail) and share all 12 fixtures byte-for-byte. | Spec: every state is a one-cell glyph plus a word, never colour alone, with ASCII and piped fallbacks. shui: its spinner ignores NO_MOTION. |
| task steps | v0.8.0 | `shui task-start\|task-done`, step counter | `Steps` | Presentational step list with six distinct state shapes (`✓`, spinner, `⚠`, `✗`, `-`, `◌`). | Spec: six distinct shapes read without colour; running step holds a still frame under NO_MOTION. |
| skeleton rows | planned | missing | `SkeletonBar`, `SkeletonRows` |  | not audited |
| loading screen | kind-specific | missing | `LoadingScreen` |  | not audited |
| terminal tab progress (OSC 9;4) | planned | inside `progress`, `spinner`, `timeline` | `useTerminalProgress` (not exported) |  | not audited |
| synchronised output | planned | missing | built into the renderer |  | not audited |
| motion policy (NO_MOTION, screen reader) | planned | missing | built in | shui ignores NO_MOTION. | shui: missing. |
| typewriter, fade-in | deprecated | `shui typewriter\|fade-in` | missing | Break principle 4. | Motion as decoration, with no reduced-motion path. |
