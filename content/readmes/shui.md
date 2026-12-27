---
title: "shui"
description: "🌊 Fluid terminal UI for Zsh — a design system for the shell"
hasDocs: true
---

## Features

- **Unified message API** — `shui message <type> <text>` covers success, error, warning, info, and muted in one consistent command
- **Token-based theme engine** — swap colours, icons, and styles via environment variables without touching component code; ships with `default`, `minimal`, and `plain` themes
- **Inline components** — `badge` and `pill` write to stdout without a newline, composing naturally inside `$(...)` expressions
- **Summary blocks** — `kv` aligns facts, `list` puts one item per line under a counted state header, `tally` sums a run in one line; every state is shown by shape and word, never colour alone
- **Interactive prompts** — `confirm`, `select`, `radio`, `multiselect`, and `input` with keyboard navigation and sensible defaults; `multiselect` can also draw aligned columns, a detail pane that follows the cursor and a live footer, or a grouped full-screen picker with collapsible groups, custom keys and a pinned detail pane (`zsh examples/picker.zsh`)
- **Progress & spinners** — `progress`, `spinner`, and `loader` with optional native iTerm2 dock-badge integration
- **Timeline** — one rail from title to ending for a command that runs top to bottom: steps that keep their exit code, notes, a question, and a clean stop on Ctrl-C
- **Full screen** — `shui screen enter` takes the alternate screen with a top bar, a scrolling body and a pinned footer; every exit, Ctrl-C included, puts the terminal back and leaves a receipt in the main screen
- **Zero dependencies** — a single `source shui.zsh` is all you need; no npm, no brew, no external tools
- **NO_COLOR aware** — respects the [NO_COLOR](https://no-color.org/) convention and degrades gracefully to plain ASCII

## Install

Clone into a convenient location and source the entry point:

```sh
git clone https://github.com/kud/shui ~/.shui
```

Then add to your `.zshrc`:

```zsh
source ~/.shui/shui.zsh
```

Or source it inline at the top of any script:

```zsh
#!/usr/bin/env zsh
source "${0:A:h}/lib/shui/shui.zsh"
```

### Completion

`shui <TAB>` completes subcommands (with descriptions) and their values —
types, `theme` subcommands, `input --validate` rules, and more. Sourcing
`shui.zsh` in an interactive shell registers it automatically. For the
canonical setup, add the completions directory to `$fpath` before `compinit`:

```zsh
fpath+=(~/.shui/completions)
autoload -Uz compinit && compinit
```

## Usage

```console
$ shui message success "Deployment complete"
✅ Deployment complete

$ shui message error "Build failed"
❌ Build failed

$ shui message warning "Config file missing, using defaults"
⚠️  Config file missing, using defaults

$ shui message info "Fetching dependencies…"
ℹ️  Fetching dependencies…

$ label=$(shui badge "v0.4.4")
$ shui message success "Released ${label}"
✅ Released [v0.4.4]

$ shui confirm "Deploy to production?"
? Deploy to production? [y/N]
```

`shui usage` gives every command the same help, with the two ways to run it side by side:

```console
$ shui usage --name=tmp --summary="temporary file manager" \
    --direct="tmp <command> [options]" --interactive="tmp|opens a picker" \
    --command="clean|move all contents to trash" --option="-y, --yes|do not ask"
tmp · temporary file manager

Usage
  direct       tmp <command> [options]
  interactive  tmp · opens a picker

Commands
  clean       move all contents to trash

Options
  -y, --yes   do not ask
  -h, --help  show this help
```

`multiselect` with `--columns`, `--details` and `--footer`: aligned columns, a pane that follows the cursor, and a total that follows the ticks.

![multiselect with columns, a detail pane and a footer](https://raw.githubusercontent.com/kud/shui/HEAD/assets/multiselect-columns.png)

`shui screen` runs a flow full screen, then leaves one line behind:

```zsh
shui screen enter --title="secrets rotate" --footer="⏎ rotate  esc quit"
shui timeline start "Rotate"
shui timeline step "Roll the key" -- roll_key
shui timeline end done "Rotated."
shui screen receipt "$(shui badge prod) STRIPE_SECRET_KEY rotated"
shui screen leave
```

Switch icon sets with `SHUI_ICONS`:

```zsh
SHUI_ICONS=nerd  # default — requires a Nerd Font
SHUI_ICONS=emoji # Unicode emoji, no special font
SHUI_ICONS=none  # no icons at all
SHUI_ICONS=ascii # 7-bit ASCII glyphs, safe under any locale
```

Under a non-UTF-8 locale (`LANG`/`LC_ALL` unset, as on many bare Linux shells)
shui loads the `ascii` set on its own rather than failing; `none` is honoured as is.
