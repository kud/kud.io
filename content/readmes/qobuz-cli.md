---
title: "qobuz-cli"
description: "Command-line interface for Qobuz — search, library, and quick-open in the app"
hasDocs: true
---

## Features

- **Interactive TUI** — full-screen terminal UI (Ink/React): type to search, arrow-key navigate, drill into detail, act. Launched with bare `qobuz` or `qobuz tui`.
- **Fast search & metadata** — search albums, tracks, and artists; inspect album, artist, and track details.
- **Library & playlists** — list, add, and remove favourites; list, show, create, and edit playlists.
- **Collection stats** — `qobuz stats` shows your genre mix, hi-res ratio, and top artists/labels from the local desktop library.
- **Media-key playback control** — `play`, `next`, `previous`, `forward`, and `rewind` drive the Qobuz desktop app via real media keys (macOS, requires Accessibility permission).
- **Quick open & copy** — `open` deep-links straight into the Qobuz app; `url` (alias `copy-url`) copies a link to the clipboard — bare `qobuz url` copies the **currently-playing** track.
- **Secure login** — stores a browser-borrowed token in the macOS Keychain; no password handling.

## Install

```sh
npm install -g @kud/qobuz-cli
```

## Usage

```console
$ qobuz                             # open the interactive TUI
$ qobuz search "radiohead"          # find albums, artists, and tracks
$ qobuz open album 0634904032432    # open one in the Qobuz app
```

📚 **Full documentation → [qobuz-cli/docs](https://kud.io/projects/qobuz-cli/docs)**

## Disclaimer

This is an independent, unofficial project — not affiliated with, endorsed by, or sponsored by Qobuz. "Qobuz", the Qobuz logo, and any icons derived from it are trademarks of Qobuz Music, used here only to indicate compatibility.
