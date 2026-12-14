import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { releasesBestEffort } from "./release-policy.ts"

describe("releasesBestEffort", () => {
  it("lets a guard build or a preview render without releases", () => {
    assert.equal(releasesBestEffort({ RELEASES_BEST_EFFORT: "1" }), true)
    assert.equal(releasesBestEffort({ VERCEL_ENV: "preview" }), true)
  })

  it("keeps production and local builds strict", () => {
    assert.equal(releasesBestEffort({ VERCEL_ENV: "production" }), false)
    assert.equal(releasesBestEffort({}), false)
    assert.equal(releasesBestEffort({ RELEASES_BEST_EFFORT: "0" }), false)
  })
})
