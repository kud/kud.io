---
title: "mcp-opencode"
description: "🔮 Query any model configured in opencode from Claude — zero API keys, auto-starts the server"
hasDocs: true
---

## Features

- **No API key** — prompts go through your local opencode server, so your MCP client never holds a provider credential
- **Any model you've configured** — GPT, Claude, Gemini or whatever else opencode knows about, with allow and block lists to keep the expensive ones out
- **Live sessions** — `list_sessions`, `send` and `read` hold a conversation with a session open in your TUI, and the exchange shows up there as it happens
- **Headless jobs** — `start_instance`, `task` and `wait` run work on a private opencode server, with guard rails (no `git push`, no credentials, no permission prompts), fallback models and an optional OS sandbox
- **Starts by itself** — `query` and `list_models` start opencode's background service if it isn't running, the way the TUI does
- **Leaves nothing behind** — each `query` creates its own opencode session and deletes it afterwards

## Install

```sh
npm install -g @kud/mcp-opencode
```

Requires Node.js 20 or later and [opencode](https://opencode.ai) 2.x (`npm i -g @opencode/cli`) with at least one provider configured. For opencode 1.x, stay on `@kud/mcp-opencode@1`.

## Usage

Ask your assistant for a second opinion and it calls `query`:

```console
> Ask GPT-4.1 what could go wrong if I cache the basket total for an hour.

query  model: github-copilot/gpt-4.1
  Three things: a price change won't show until the hour is up, a voucher
  added in another tab is ignored, and a cache key without the user ID
  shows one shopper another shopper's total.
```
