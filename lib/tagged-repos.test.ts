import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import {
  createRepoSource,
  isImplausiblyShort,
  parseSavedRepos,
  reposToSave,
  serialiseRepos,
  type Repo,
} from "./tagged-repos.ts"

const repo = (name: string, extra: Partial<Repo> = {}): Repo => ({
  name,
  description: `About ${name}`,
  topics: ["kud-site"],
  html_url: `https://github.com/acme/${name}`,
  homepage: null,
  stargazers_count: 1,
  language: "TypeScript",
  license: { spdx_id: "MIT" },
  pushed_at: "2026-01-01T00:00:00Z",
  created_at: "2025-01-01T00:00:00Z",
  ...extra,
})
const repos = (count: number) =>
  Array.from({ length: count }, (_, i) => repo(`tool-${String(i).padStart(3, "0")}`))
const names = (list: Repo[]) => list.map((item) => item.name).sort()

const found = (items: unknown[]) => async () =>
  Response.json({ items, total_count: items.length, incomplete_results: false })
const refused = async () => {
  throw new TypeError("fetch failed", { cause: { code: "ECONNREFUSED" } })
}

const source = (
  fetchImpl: () => Promise<Response>,
  saved: Repo[],
  now?: () => number,
) => {
  let requests = 0
  const read = createRepoSource({
    query: "user:acme",
    headers: () => ({}),
    readSaved: () => saved,
    now,
    options: {
      sleep: async () => {},
      fetchImpl: (() => {
        requests += 1
        return fetchImpl()
      }) as typeof fetch,
    },
  })
  return { read, requests: () => requests }
}

const failures: [string, () => Promise<Response>][] = [
  ["a refused connection", refused],
  [
    "a timeout",
    async () => {
      throw new DOMException("The operation timed out", "TimeoutError")
    },
  ],
  ["a server error", async () => new Response("", { status: 503 })],
  [
    "an exhausted rate limit",
    async () =>
      new Response("{}", {
        status: 403,
        headers: { "x-ratelimit-remaining": "0" },
      }),
  ],
  ["an HTML page", async () => new Response("<!DOCTYPE html>")],
  ["a list of something else", found([{ id: 1 }, null])],
  ["an empty search", found([])],
  [
    "incomplete results",
    async () =>
      Response.json({ items: repos(91), total_count: 91, incomplete_results: true }),
  ],
]

describe("createRepoSource", () => {
  it("returns what the search found", async () => {
    const { read } = source(found(repos(92)), repos(91))
    assert.deepEqual(names(await read()), names(repos(92)))
  })

  it("needs no saved list while the search answers", async () => {
    const { read } = source(found(repos(5)), [])
    assert.equal((await read()).length, 5)
  })

  for (const [name, fetchImpl] of failures) {
    it(`serves the saved list on ${name}`, async () => {
      const { read } = source(fetchImpl, repos(91))
      assert.deepEqual(names(await read()), names(repos(91)))
    })

    it(`throws on ${name} with no saved list`, async () => {
      const { read } = source(fetchImpl, [])
      await assert.rejects(read(), /No project list/)
      // And keeps throwing: the remembered failure must not read as an answer.
      await assert.rejects(read(), /No project list/)
    })
  }

  it("accepts a few removals, and refuses a tenth of the site going at once", async () => {
    const saved = repos(91)
    assert.equal((await source(found(saved.slice(9)), saved).read()).length, 82)
    assert.equal((await source(found(saved.slice(10)), saved).read()).length, 91)
  })

  it("serves the saved list latest push first, as the search does", async () => {
    const saved = [
      repo("a", { pushed_at: "2026-01-01T00:00:00Z" }),
      repo("b", { pushed_at: "2026-03-01T00:00:00Z" }),
    ]
    const list = await source(refused, saved).read()
    assert.deepEqual(list.map((item) => item.name), ["b", "a"])
  })

  it("asks a failing GitHub once, then again after five minutes", async () => {
    let time = 0
    let up = false
    const { read, requests } = source(
      () => (up ? found(repos(92))() : refused()),
      repos(91),
      () => time,
    )
    await read()
    const first = requests()
    up = true
    assert.equal((await read()).length, 91)
    assert.equal(requests(), first)
    time = 5 * 60_000
    assert.equal((await read()).length, 92)
  })
})

describe("isImplausiblyShort", () => {
  it("counts the repos that went, not the difference in length", () => {
    const renamed = repos(91).map((item, i) =>
      i < 20 ? repo(`new-${i}`) : item,
    )
    assert.equal(isImplausiblyShort(renamed, repos(91)), true)
  })

  it("lets a small list lose three", () => {
    assert.equal(isImplausiblyShort(repos(5).slice(3), repos(5)), false)
    assert.equal(isImplausiblyShort(repos(5).slice(4), repos(5)), true)
  })
})

describe("reposToSave", () => {
  it("leaves private repos out", () => {
    const list = [repo("open"), repo("closed", { private: true })]
    assert.deepEqual(names(reposToSave(list, [])), ["open"])
  })

  it("does not change for a star or a push, only for a real change", () => {
    const saved = reposToSave([repo("a"), repo("b")], [])
    const busy = { stargazers_count: 9, pushed_at: "2026-02-02T00:00:00Z" }
    const next = reposToSave(
      [repo("b", { ...busy, description: "New words" }), repo("a", busy)],
      saved,
    )
    assert.deepEqual(next[0], saved[0])
    assert.equal(next[1].description, "New words")
    assert.equal(next[1].stargazers_count, 9)
  })

  it("survives a round trip through the file", () => {
    const list = reposToSave(repos(3), [])
    assert.deepEqual(parseSavedRepos(serialiseRepos(list)), list)
  })
})

describe("content/projects/repos.json", () => {
  it("is a list the build can fall back on", () => {
    const json = readFileSync("content/projects/repos.json", "utf8")
    const saved = parseSavedRepos(json)
    assert.ok(saved.length > 0)
    assert.ok(saved.every((item) => item.topics?.includes("kud-site")))
  })
})

describe("parseSavedRepos", () => {
  it("reads a damaged file as no list", () => {
    for (const json of ["", "{}", "[]", '{"a":{}}', '{"a":null}', '{"a":', "null"])
      assert.deepEqual(parseSavedRepos(json), [])
  })
})
