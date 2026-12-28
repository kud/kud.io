---
title: "mcp-jenkins"
description: "🛠️ Drive Jenkins from Claude — trigger builds, watch pipelines, and manage CI/CD jobs & nodes"
hasDocs: true
---

## Features

- **Failure diagnosis** — the failing stage, its error lines, the failed tests and the report links of a build, in one call
- **Builds and pipelines** — trigger, stop and replay builds, follow each stage, read logs, test results and artefacts
- **Jobs, queue and nodes** — search jobs in nested folders and multibranch pipelines, edit them, cancel queued builds, take agents offline
- **Several Jenkins servers** — connect to more than one from a single config
- **Your choice of tools** — expose only the ones you want, out of 40
- **Every sign-in** — API token, bearer token or anonymous
- **No MCP plugin on the server** — it runs on your machine and talks to the Jenkins REST API

## Install

You need Node.js 22 or later, and a [Jenkins API token](https://kud.io/projects/mcp-jenkins/docs/authentication).

With Claude Code:

```sh
claude mcp add --transport stdio --scope user jenkins \
  --env MCP_JENKINS_URL=https://jenkins.example.com \
  --env MCP_JENKINS_USER=your_username \
  --env MCP_JENKINS_API_TOKEN=your_api_token \
  -- npx --yes @kud/mcp-jenkins@latest
```

With any other client, add this to its MCP config:

```json
{
  "mcpServers": {
    "jenkins": {
      "command": "npx",
      "args": ["--yes", "@kud/mcp-jenkins@latest"],
      "env": {
        "MCP_JENKINS_URL": "https://jenkins.example.com",
        "MCP_JENKINS_USER": "your_username",
        "MCP_JENKINS_API_TOKEN": "your_api_token"
      }
    }
  }
}
```

The [installation guide](https://kud.io/projects/mcp-jenkins/docs/installation) covers Claude Desktop, Cursor, VS Code, Windsurf, GitHub Copilot and JetBrains.

## Usage

Ask in plain words:

- "Why did this build fail? https://jenkins.example.com/job/app/3/"
- "Which stage is the `deploy` build on?"
- "Trigger `deploy` with ENV set to dev."
- "What is waiting in the queue?"
