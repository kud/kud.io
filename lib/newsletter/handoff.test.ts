import { describe, it } from "node:test"
import assert from "node:assert/strict"
import {
  EDITOR_STARTS,
  MAX_FAILED_LOOKS,
  MAX_WAIT_MS,
  londonMinutes,
  nextLook,
  waitForReady,
} from "./handoff.ts"

const MINUTE = 60_000
const at = (iso: string) => Date.parse(iso)

// A clock that only moves when the run sleeps.
const run = (start: string, look: (now: number) => string[]) => {
  let now = at(start)
  let looks = 0
  const result = waitForReady({
    look: async () => {
      looks++
      return look(now)
    },
    now: () => now,
    sleep: async (ms) => {
      now += ms
    },
    log: () => {},
  })
  return { result, now: () => now, looks: () => looks }
}

const readyFrom = (iso: string) => (now: number) => (now >= at(iso) ? ["the edition"] : [])

describe("london clock", () => {
  it("follows GMT in winter and BST in summer", () => {
    assert.equal(londonMinutes(at("2026-12-23T18:30:00Z")), EDITOR_STARTS)
    assert.equal(londonMinutes(at("2026-07-23T17:30:00Z")), EDITOR_STARTS)
  })
  it("counts midnight as zero", () => {
    assert.equal(londonMinutes(at("2026-12-23T00:05:00Z")), 5)
  })
})

describe("nextLook", () => {
  const next = (iso: string) => nextLook(at(iso), at(iso))
  it("does not wait outside the window", () => {
    assert.equal(next("2026-12-23T13:29:00Z"), null)
    assert.equal(next("2026-12-23T22:00:00Z"), null)
    assert.equal(next("2026-12-23T03:00:00Z"), null)
  })
  it("looks rarely before the editor starts, and never past that time", () => {
    assert.equal(next("2026-12-23T13:30:00Z"), 15 * MINUTE)
    assert.equal(next("2026-12-23T18:26:00Z"), 4 * MINUTE)
    assert.equal(next("2026-12-23T18:30:00Z"), 2 * MINUTE)
  })
  it("stops before the runner's six-hour limit", () => {
    const start = at("2026-12-23T13:30:00Z")
    assert.equal(nextLook(start + MAX_WAIT_MS, start), null)
    assert.equal(nextLook(start + MAX_WAIT_MS - 2 * MINUTE, start), 2 * MINUTE)
  })
})

describe("waitForReady", () => {
  it("hands the edition off within two minutes of Ready", async () => {
    const r = run("2026-12-23T14:07:00Z", readyFrom("2026-12-23T18:41:00Z"))
    assert.deepEqual(await r.result, ["the edition"])
    assert.ok(r.now() - at("2026-12-23T18:41:00Z") <= 2 * MINUTE)
  })
  it("does the same in summer time", async () => {
    const r = run("2026-07-23T12:40:00Z", readyFrom("2026-07-23T17:41:00Z"))
    assert.deepEqual(await r.result, ["the edition"])
    assert.ok(r.now() - at("2026-07-23T17:41:00Z") <= 2 * MINUTE)
  })
  it("still reaches the editor's hour from the earliest start", async () => {
    const r = run("2026-12-23T13:30:00Z", readyFrom("2026-12-23T18:46:00Z"))
    assert.deepEqual(await r.result, ["the edition"])
  })
  it("looks once at night, and takes an edition left Ready", async () => {
    const quiet = run("2026-12-23T03:00:00Z", () => [])
    assert.deepEqual(await quiet.result, [])
    assert.equal(quiet.looks(), 1)
    const left = run("2026-12-23T03:00:00Z", () => ["the edition"])
    assert.deepEqual(await left.result, ["the edition"])
  })
  it("gives up when the window closes", async () => {
    const r = run("2026-12-23T18:00:00Z", () => [])
    assert.deepEqual(await r.result, [])
    assert.equal(londonMinutes(r.now()), 22 * 60)
  })
  it("survives a passing failure", async () => {
    let looks = 0
    const r = run("2026-12-23T18:30:00Z", () => {
      if (++looks < MAX_FAILED_LOOKS) throw new Error("502")
      return ["the edition"]
    })
    assert.deepEqual(await r.result, ["the edition"])
  })
  it("fails when the looks keep failing, or the only one did", async () => {
    const broken = () => {
      throw new Error("401")
    }
    const evening = run("2026-12-23T18:30:00Z", broken)
    await assert.rejects(evening.result, /401/)
    assert.equal(evening.looks(), MAX_FAILED_LOOKS)
    await assert.rejects(run("2026-12-23T03:00:00Z", broken).result, /401/)
  })
})
