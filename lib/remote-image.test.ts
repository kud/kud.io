import { after, before, describe, it } from "node:test"
import assert from "node:assert/strict"
import { createServer, type ServerResponse } from "node:http"
import type { AddressInfo } from "node:net"
import { createImageLoader, imageType } from "./remote-image.ts"

const SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><path d="M0 0H8V8H0Z"/></svg>'

// The page GitHub's raw host really served on 2026-12-25, details removed.
const MAX_CONN = `
<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN"
 "http://www.w3.org/TR/xhtml1/DTD/xhtml1-strict.dtd">
<html>
  <head><title>503 Backend.max_conn reached</title></head>
  <body><h1>Error 503 Backend.max_conn reached</h1></body>
</html>
`

const send = (res: ServerResponse, status: number, type: string, body: string) =>
  res.writeHead(status, { "content-type": type }).end(body)

const hits: Record<string, number> = {}
let running = 0
let peak = 0

const routes: Record<string, (res: ServerResponse, hit: number) => void> = {
  "/good.svg": (res) => send(res, 200, "image/svg+xml", SVG),
  "/503.svg": (res) => send(res, 503, "text/html", MAX_CONN),
  "/200-html.svg": (res) => send(res, 200, "text/html", MAX_CONN),
  "/200-mislabelled.svg": (res) => send(res, 200, "image/svg+xml", MAX_CONN),
  "/404.svg": (res) => send(res, 404, "text/plain", "404: Not Found"),
  "/stalled.svg": () => {},
  "/recovers.svg": (res, hit) =>
    hit === 1
      ? send(res, 503, "text/html", MAX_CONN)
      : send(res, 200, "image/svg+xml", SVG),
  "/recovers-later.svg": (res, hit) =>
    hit <= 3
      ? send(res, 503, "text/html", MAX_CONN)
      : send(res, 200, "image/svg+xml", SVG),
}

const server = createServer((req, res) => {
  const path = req.url ?? "/"
  hits[path] = (hits[path] ?? 0) + 1
  running++
  peak = Math.max(peak, running)
  res.on("close", () => running--)
  if (path.startsWith("/slow/"))
    setTimeout(() => send(res, 200, "image/svg+xml", SVG), 20)
  else routes[path](res, hits[path])
})

let origin = ""
before(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
after(() => {
  server.closeAllConnections()
  server.close()
})

const loader = (options = {}) =>
  createImageLoader({ baseDelayMs: 5, timeoutMs: 100, ...options })

describe("createImageLoader", () => {
  it("returns a good SVG", async () => {
    const image = await loader()(`${origin}/good.svg`)
    assert.equal(image?.type, "image/svg+xml")
    assert.equal(image?.bytes.toString("utf8"), SVG)
  })

  it("gives up on a 503 page after three tries", async () => {
    assert.equal(await loader()(`${origin}/503.svg`), null)
    assert.equal(hits["/503.svg"], 3)
  })

  it("rides out a passing 503", async () => {
    const image = await loader()(`${origin}/recovers.svg`)
    assert.equal(image?.type, "image/svg+xml")
  })

  it("refuses an HTML page served with a 200, whatever its label", async () => {
    assert.equal(await loader()(`${origin}/200-html.svg`), null)
    assert.equal(await loader()(`${origin}/200-mislabelled.svg`), null)
  })

  it("never retries a 404", async () => {
    assert.equal(await loader()(`${origin}/404.svg`), null)
    assert.equal(hits["/404.svg"], 1)
  })

  it("abandons a stalled request", async () => {
    assert.equal(await loader()(`${origin}/stalled.svg`), null)
    assert.equal(hits["/stalled.svg"], 1)
  })

  it("returns null when nothing answers at all", async () => {
    assert.equal(await loader()("http://127.0.0.1:1/icon.svg"), null)
  })

  it("holds the whole load, queue included, to one deadline", async () => {
    const load = loader({ concurrency: 1, timeoutMs: 10_000, deadlineMs: 150 })
    const started = Date.now()
    const images = await Promise.all(
      [1, 2, 3].map((n) => load(`${origin}/stalled.svg#${n}`)),
    )
    assert.deepEqual(images, [null, null, null])
    assert.ok(Date.now() - started < 2000)
  })

  it("fetches each image once, a few at a time", async () => {
    peak = 0
    const load = loader({ concurrency: 4, timeoutMs: 5000 })
    const paths = Array.from({ length: 30 }, (_, n) => `/slow/${n}.svg`)
    const images = await Promise.all(
      [...paths, ...paths].map((path) => load(`${origin}${path}`)),
    )
    assert.ok(images.every((image) => image?.type === "image/svg+xml"))
    assert.ok(paths.every((path) => hits[path] === 1))
    assert.ok(peak <= 4, `peak ${peak}`)
  })

  it("forgets a failure, so a later page may still get the image", async () => {
    const load = loader()
    assert.equal(await load(`${origin}/recovers-later.svg`), null)
    assert.equal((await load(`${origin}/recovers-later.svg`))?.type, "image/svg+xml")
  })
})

describe("imageType", () => {
  it("reads the bytes, not the name", () => {
    const type = (body: string) => imageType(Buffer.from(body, "latin1"))
    assert.equal(type("\x89PNG\r\n\x1a\nrest"), "image/png")
    assert.equal(type("\xff\xd8\xff\xe0rest"), "image/jpeg")
    assert.equal(type("RIFF\0\0\0\0WEBPrest"), "image/webp")
    assert.equal(type(`<?xml version="1.0"?>\n<!-- a -->\n${SVG}\n`), "image/svg+xml")
    assert.equal(
      type(`<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/x.dtd">${SVG}`),
      "image/svg+xml",
    )
  })

  it("refuses HTML, HTML holding an SVG, and a cut-off SVG", () => {
    assert.equal(imageType(Buffer.from(MAX_CONN)), null)
    assert.equal(imageType(Buffer.from(`<html>${SVG}</html>`)), null)
    assert.equal(imageType(Buffer.from(SVG.slice(0, -8))), null)
  })
})
