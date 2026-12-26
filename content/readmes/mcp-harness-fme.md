---
title: "mcp-harness-fme"
description: "🚩 Manage Harness FME (Split.io) feature flags & segments from any MCP client — list, toggle, kill"
hasDocs: true
---

## Features

- **40 tools** — workspaces, environments, feature flags and their definitions, classic and rule-based segments, and change requests
- **One flag, every environment** — `compare_flag_environments` reads them all in one call and lists the fields that differ; `get_flag_history` shows what changed and when, for changes made through an approval flow
- **Kill and restore** — kill a flag to send all traffic to its default treatment, and bring it back with one more call
- **A guard on destructive calls** — every delete, kill, archive and disable needs `confirm: true`
- **Readable by default** — times come with an ISO 8601 twin, owners with their names, and you can pass workspaces and environments by name or ID
- **Approval flows** — submit a rule-based segment change as a request, with approvers if you need them

## Install

There's nothing to install: your MCP client runs the server with `npx`. You need Node.js 20 or later and a [Harness FME API key](https://kud.io/projects/mcp-harness-fme/docs). To check that it starts:

```sh
MCP_HARNESS_FME_API_KEY=your_api_key npx --yes @kud/mcp-harness-fme@latest
```

## Usage

Ask in plain words, and your assistant picks the tool:

```console
> Is new-checkout set up the same way in Staging and Production?

compare_flag_environments  workspace: Shop  flag: new-checkout
  Not quite. Both default to "off", but Staging lets all its traffic
  into the rules and Production only 20%.
```
