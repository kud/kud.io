import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { fetchImage } from "./fetch-image.ts"

const answering = (...steps: (() => Response)[]) => {
  let calls = 0
  const fetchImpl = (async () =>
    steps[Math.min(calls++, steps.length - 1)]()) as typeof fetch
  return { options: { fetchImpl, sleep: async () => {} }, calls: () => calls }
}

const unavailable = () => new Response("<html>503</html>", { status: 503 })

describe("fetchImage", () => {
  it("returns the image's bytes", async () => {
    const { options } = answering(() => new Response("<svg/>"))
    assert.equal((await fetchImage("https://x/icon.svg", options)).toString(), "<svg/>")
  })

  it("rides out a passing 503", async () => {
    const { options } = answering(unavailable, () => new Response("<svg/>"))
    assert.equal((await fetchImage("https://x/icon.svg", options)).toString(), "<svg/>")
  })

  it("never returns an error page as an image", async () => {
    const down = answering(unavailable)
    await assert.rejects(fetchImage("https://x/icon.svg", down.options), /503/)
    assert.equal(down.calls(), 3)
    const missing = answering(() => new Response("404: Not Found", { status: 404 }))
    await assert.rejects(fetchImage("https://x/icon.svg", missing.options), /404/)
  })
})
