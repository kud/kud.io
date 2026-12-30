---
title: "cli-shot"
description: "Automatic screenshots of interactive CLIs — pty capture, terminal emulation, PNG out"
hasDocs: true
---

Point it at a CLI. It asks which screens the CLI has, opens each one, and writes
an image per screen. No per-project script, no keystroke tables, no hand-cropped
window captures that go stale the next time the UI moves.

## Features

- **Screens discovered, not hardcoded** — asks the CLI via `--screen list`, so a tab you add shows up in the next run without touching this package
- **Real terminal emulation** — the pty stream is resolved to the grid a user would see, rather than every redraw concatenated
- **Fixtures by default** — `--mock` is on unless you opt out, because a screenshot outlives the moment it was taken
- **Deterministic and headless** — fixed size, fixed data, no window manager, runnable in CI
- **Scriptable last mile** — `--keys` reaches state a screen name can't address
- **Recordings too** — `--format cast` writes asciicast v2, `--format web` a static replay page ready for Vercel, and `--format gif` / `mp4` that page's window as a moving image

## Install

```sh
npm install --global @kud/cli-shot
brew install charmbracelet/tap/freeze   # the renderer
```

`gif` and `mp4` output also need ffmpeg and Playwright — see [Recordings](https://kud.io/projects/cli-shot/docs/recordings).

## Usage

```sh
cli-shot --out assets/screenshots -- pcloud
```

Everything after `--` is the command being driven. It needs to accept `--mock`, `--screen <name>` and `--screen list` — [the contract](https://kud.io/projects/cli-shot/docs/contract) — and cli-shot then writes one PNG per screen it lists, from fixtures.

The rest is in the documentation:

- [Usage](https://kud.io/projects/cli-shot/docs/usage) — every flag, and what cli-shot adds to your command
- [The contract](https://kud.io/projects/cli-shot/docs/contract) — what makes a CLI shootable
- [Recordings](https://kud.io/projects/cli-shot/docs/recordings) — asciicast, the web player, GIF and MP4
- [How it works](https://kud.io/projects/cli-shot/docs/how-it-works) — the capture pipeline and its limits
- [Library API](https://kud.io/projects/cli-shot/docs/api) — shooting from Node
