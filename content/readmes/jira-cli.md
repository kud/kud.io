---
title: "jira-cli"
description: "Jira on the command line — read issues, comments and attachments as plain text"
hasDocs: true
---

## Features

- **Attachments as text** — list what is attached, with the comment it came from, and print text files straight to stdout or download the rest
- **Plain and pipeable** — black and white output, `--json` on most reads, stable exit codes
- **Full issue workflow** — create, edit, transition (with a resolution), comment, link, watch, rank and log work
- **Projects, boards and sprints** — browse projects, boards, sprints, epics and the backlog, read a board's settings, and list a board's issues through one of its quick filters
- **Saved filters** — view, create, edit, share and delete filters, with the owner named when a change is refused
- **Automation rules** — list, export, import and switch Jira Automation rules, with secrets redacted on request
- **Workflows** — read statuses, transitions and conditions, and find the workflow an issue type uses; `whoami --permissions` says what the account may administer
- **Interactive board** — bare `jira` opens your issues as tabs, with search and in-place writes; Ink loads only for this view

## Install

```sh
npm install -g @kud/jira-cli
```

## Usage

Only the API token is a secret, so only the token comes from the environment:

```sh
export ATLASSIAN_API_TOKEN=...
jira init --base-url jira.example.com --email you@example.com
```

```console
$ jira attachment list ACME-1234
ID      FILENAME     SIZE   TYPE        FROM
292542  error.log    22.0KB text/plain  comment by Ada Lovelace
292731  screen.png   118KB  image/png   description

$ jira attachment read ACME-1234 error.log | grep -i timeout
```

Run `jira` with no arguments in a terminal for the interactive board.
