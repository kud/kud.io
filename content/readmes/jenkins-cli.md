---
title: "jenkins-cli"
description: "🧰 Jenkins in your terminal — interactive TUI, scriptable build commands and smart log highlighting"
hasDocs: true
---

## Features

- **Failure diagnosis** — `jenkins why` explains a red build in one screen: each failing stage, the error lines pulled out of its step log, report links, skipped stages folded away
- **Interactive TUI** — a full-screen explorer for jobs, builds and live logs
- **Log streaming** — follow console output in real time, with syntax highlighting
- **Artifacts** — list, filter and download build artifacts
- **Multi-server profiles** — named servers with their own credentials, multibranch jobs included
- **Scriptable** — every command takes `--json`

## Install

```sh
npm install -g @kud/jenkins-cli
```

Binary: `jenkins` · Requires Node.js >= 22.12

## Usage

```console
$ jenkins why acme/api-gateway/feature/login
  ✗ acme/api-gateway/feature/login #12 · failed at E2E tests · 6m 12s
  https://ci.example.com/job/acme/job/api-gateway/job/feature%2Flogin/12/

  ⚠ unstable  Image scan
              3 high vulnerabilities

  ✗ failed    E2E tests, in npm test
               FAIL  src/cart.test.ts > applies the coupon
              Error: expected 3 to be 4
              line 1 of 15

  - not run   Deploy

  Tests · 1 of 5 failed

  ✗ failed    cart.applies the coupon
              Error: expected 3 to be 4

  Log: jenkins why acme/api-gateway/feature/login 12 --tail

$ jenkins status my-pipeline
  ✓ my-pipeline #42 · passed · 2m 14s

  Started  today 14:02
  Cause    Started by an SCM change

  Parameters

  BRANCH  main

$ jenkins logs my-pipeline --follow
$ jenkins interactive
```
