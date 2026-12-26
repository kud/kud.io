import { after, before, describe, it } from "node:test"
import assert from "node:assert/strict"
import { createServer, type ServerResponse } from "node:http"
import type { AddressInfo } from "node:net"
import { raycastContribution, repoContribution } from "./contribution-lookups.ts"

const REPO = {
  repo: "acme/terminal",
  label: "Terminal",
  note: "Patches.",
  icon: "/contributions/terminal.png",
}
const EXTENSION = { owner: "acme", slug: "tabs" }

// What the row still shows when GitHub says nothing usable.
const BARE = {
  kind: "repo",
  repo: "acme/terminal",
  label: "Terminal",
  note: "Patches.",
  description: null,
  ownerAvatar: "/contributions/terminal.png",
  mergedPrs: 0,
  stars: 0,
  url: "https://github.com/acme/terminal",
}

let answer: (res: ServerResponse, path: string) => void
const server = createServer((req, res) => answer(res, req.url ?? "/"))
let origin = ""
before(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
after(() => {
  server.closeAllConnections()
  server.close()
})

// The lookups' own URLs, sent to another host.
const via = (host: string) => ({
  baseDelayMs: 5,
  timeoutMs: 100,
  fetchImpl: ((input: string, init?: RequestInit) =>
    fetch(input.replace(/^https:\/\/[^/]+/, host), init)) as typeof fetch,
})

const degrades = async (host: string) => {
  assert.deepEqual(await repoContribution("kud", REPO, undefined, via(host)), BARE)
  assert.equal(await raycastContribution(EXTENSION, via(host)), null)
}

describe("contribution lookups", () => {
  it("reads the live figures", async () => {
    const payloads: Record<string, unknown> = {
      search: { total_count: 4 },
      repos: {
        description: "A terminal",
        html_url: "https://github.com/acme/terminal",
        stargazers_count: 12,
        owner: { avatar_url: "https://example.com/a.png" },
      },
      api: { title: "Tabs", download_count: 30, commands: [{}, {}], icons: { light: "l.png" } },
    }
    answer = (res, path) => res.end(JSON.stringify(payloads[path.split("/")[1]]))
    assert.deepEqual(await repoContribution("kud", REPO, undefined, via(origin)), {
      ...BARE,
      description: "A terminal",
      mergedPrs: 4,
      stars: 12,
    })
    const tabs = await raycastContribution(EXTENSION, via(origin))
    assert.equal(tabs?.downloads, 30)
    assert.equal(tabs?.commands, 2)
    assert.equal(tabs?.icon, "l.png")
    assert.equal(tabs?.installUrl, "raycast://extensions/acme/tabs?source=webstore")
  })

  it("degrades on a refused connection", () => degrades("http://127.0.0.1:1"))

  it("degrades on a stalled request", async () => {
    answer = () => {}
    await degrades(origin)
  })

  it("degrades on an error status", async () => {
    answer = (res) => res.writeHead(503).end("<html>503</html>")
    await degrades(origin)
  })

  it("degrades on a payload that is not JSON, or not the one expected", async () => {
    for (const body of ["<html>oops</html>", "", "null", "[]", '"text"', "{}",
      '{"title":7,"total_count":"4","stargazers_count":null,"owner":null,"icons":null,"html_url":3}']) {
      answer = (res) => res.end(body)
      await degrades(origin)
    }
  })
})
