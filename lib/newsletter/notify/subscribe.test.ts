import { afterEach, beforeEach, describe, it, mock } from "node:test"
import assert from "node:assert/strict"
import { signupStateOf } from "../language.ts"
import type { EmailConfig } from "./config.ts"
import {
  ADDRESS_WINDOW,
  COUNTER_WINDOW,
  OVERALL_LIMIT,
  VISITOR_LIMIT,
  addressKey,
  createLimiter,
  visitorKey,
  type CounterStore,
} from "./limit.ts"
import { createResendProvider } from "./resend.ts"
import { subscribe } from "./subscribe.ts"

const SECRET = "test-secret-not-real"
const START = Math.ceil(Date.UTC(2026, 10, 14, 19) / ADDRESS_WINDOW) * ADDRESS_WINDOW

const config: EmailConfig = {
  RESEND_API_KEY: "k",
  RESEND_SEGMENT_FR: "seg-fr",
  RESEND_SEGMENT_EN: "seg-en",
  NEWSLETTER_FROM: "News <news@example.org>",
  NEWSLETTER_SIGNING_SECRET: SECRET,
}

const memoryStore = () => {
  const entries = new Map<string, { value: number; ttl: number }>()
  const store: CounterStore = {
    get: async (key) => entries.get(key)?.value ?? null,
    set: async (key, value, { ttl }) => entries.set(key, { value, ttl }),
  }
  return { store, entries }
}

const brokenStore: CounterStore = {
  get: async () => Promise.reject(new Error("down")),
  set: async () => Promise.reject(new Error("down")),
}

const resendWith = (fetch: (url: string, init: RequestInit) => Promise<Response>) =>
  createResendProvider({
    apiKey: "k",
    from: config.NEWSLETTER_FROM,
    segments: { fr: "seg-fr", en: "seg-en" },
    fetch: fetch as typeof globalThis.fetch,
  })

const refusal = (status: number, name: string) =>
  Response.json({ statusCode: status, name, message: "refused" }, { status })

// Resend as documented: a key it has seen in the last 24 hours sends nothing,
// and answers 409 when the body differs.
const fakeResend = () => {
  const seen = new Map<string, { body: string; at: number }>()
  const sent: string[] = []
  const provider = resendWith(async (_url, init) => {
    const key = new Headers(init.headers).get("Idempotency-Key")
    const body = String(init.body)
    const earlier = key ? seen.get(key) : undefined
    if (earlier && Date.now() - earlier.at < 24 * 3600_000)
      return earlier.body === body
        ? Response.json({ id: "e1" })
        : refusal(409, "invalid_idempotent_request")
    if (key) seen.set(key, { body, at: Date.now() })
    sent.push(JSON.parse(body).to[0])
    return Response.json({ id: "e1" })
  })
  return { provider, sent }
}

const URL_SUBSCRIBE = "https://kud.io/api/newsletter/subscribe"
const HOME = "203.0.113.7"

const post = (email: string, ip = HOME, fields: Record<string, string> = {}) =>
  new Request(URL_SUBSCRIBE, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-real-ip": ip },
    body: JSON.stringify({ email, lang: "en", ...fields }),
  })

const postForm = (email: string, ip = HOME) =>
  new Request(URL_SUBSCRIBE, {
    method: "POST",
    headers: { "x-real-ip": ip },
    body: new URLSearchParams({ email, lang: "en" }),
  })

const site = (store: CounterStore = memoryStore().store) => {
  const { provider, sent } = fakeResend()
  // Each server instance has a limiter of its own; the store and the provider
  // are what they share.
  const instance = () => {
    const limit = createLimiter({ store })
    return (request: Request) => subscribe(request, { config, provider, limit })
  }
  return { instance, sent }
}

const reader = (n: number) => `reader${n}@example.org`
const visitor = (n: number) => `198.51.100.${n}`

let logged: string[] = []
beforeEach(() => {
  logged = []
  mock.timers.enable({ apis: ["Date"], now: START })
  mock.method(console, "error", (line: string) => void logged.push(line))
})
afterEach(() => {
  mock.timers.reset()
  mock.restoreAll()
})

describe("one confirmation email per address", () => {
  it("sends once however often, and from wherever, the address is given", async () => {
    const { instance, sent } = site()
    for (let n = 1; n <= 10; n++) {
      const response = await instance()(post("reader@example.org", visitor(n)))
      assert.equal(response.status, 202)
      assert.deepEqual(await response.json(), { status: "pending" })
    }
    assert.deepEqual(sent, ["reader@example.org"])
  })
  it("treats the spellings of one mailbox as one address", async () => {
    const { instance, sent } = site()
    const answer = instance()
    const spellings = [
      "some.reader@gmail.com",
      "somereader+news@gmail.com",
      "Some.Reader@googlemail.com",
      "reader@example.org",
      "reader+two@example.org",
      "re.ader@example.org",
    ]
    for (const [n, email] of spellings.entries()) await answer(post(email, visitor(n)))
    assert.deepEqual(sent, ["some.reader@gmail.com", "reader@example.org", "re.ader@example.org"])
  })
  it("sends again in the next window", async () => {
    const { instance, sent } = site()
    const answer = instance()
    await answer(post("reader@example.org"))
    mock.timers.tick(ADDRESS_WINDOW)
    await answer(post("reader@example.org"))
    assert.equal(sent.length, 2)
  })
  it("counts two sends at the same moment as one, and still reports any other refusal", async () => {
    const answerTo = async (status: number, name: string) => {
      const provider = resendWith(async () => refusal(status, name))
      const limit = async () => true
      return (await subscribe(post("reader@example.org"), { config, provider, limit })).status
    }
    assert.equal(await answerTo(409, "concurrent_idempotent_requests"), 202)
    assert.equal(await answerTo(429, "daily_quota_exceeded"), 502)
    assert.equal(await answerTo(409, "something_else"), 502)
  })
})

describe("confirmation emails per visitor", () => {
  it("stops at the limit across server instances, for that visitor only", async () => {
    const { instance, sent } = site()
    for (let n = 1; n <= VISITOR_LIMIT; n++)
      assert.equal((await instance()(post(reader(n)))).status, 202)
    const response = await instance()(post(reader(99)))
    assert.equal(response.status, 429)
    assert.deepEqual(await response.json(), { status: "busy" })
    assert.equal(sent.length, VISITOR_LIMIT)
    assert.equal((await instance()(post(reader(99), visitor(1)))).status, 202)
  })
  it("holds for simultaneous requests on one instance", async () => {
    const { instance, sent } = site()
    const answer = instance()
    await Promise.all(Array.from({ length: 20 }, (_, n) => answer(post(reader(n)))))
    assert.equal(sent.length, VISITOR_LIMIT)
  })
  it("opens again in the next window", async () => {
    const { instance, sent } = site()
    const answer = instance()
    for (let n = 0; n < 10; n++) await answer(post(reader(n)))
    mock.timers.tick(COUNTER_WINDOW)
    assert.equal((await answer(post(reader(50)))).status, 202)
    assert.equal(sent.length, VISITOR_LIMIT + 1)
  })
  it("counts an IPv6 network as one visitor, and an IPv4 one by address", () => {
    const key = (ip: string) => visitorKey(new Headers({ "x-real-ip": ip }), SECRET)
    assert.equal(key("2001:db8:1:2::1"), key("2001:db8:1:2:ffff:ffff:ffff:ffff"))
    assert.equal(key("2001:DB8:1:2::1"), key("2001:0db8:0001:0002::9"))
    assert.notEqual(key("2001:db8:1:2::1"), key("2001:db8:1:3::1"))
    assert.notEqual(key("2001:db8::1"), key("2001:db9::1"))
    assert.equal(key("::ffff:203.0.113.7"), key("203.0.113.7"))
    assert.notEqual(key("203.0.113.7"), key("203.0.113.8"))
    assert.equal(visitorKey(new Headers(), SECRET), key("unknown"))
  })
  it("uses no place for a form that would send nothing", async () => {
    const { instance, sent } = site()
    const answer = instance()
    for (let n = 0; n < 10; n++) {
      assert.equal((await answer(post("not an address"))).status, 400)
      assert.equal((await answer(post(reader(n), HOME, { website: "x" }))).status, 202)
    }
    assert.equal(sent.length, 0)
    assert.equal((await answer(post(reader(1)))).status, 202)
  })
})

describe("confirmation emails overall", () => {
  it("stops at the ceiling whoever asks", async () => {
    const { instance, sent } = site()
    for (let n = 1; n <= OVERALL_LIMIT; n++)
      assert.equal((await instance()(post(reader(n), visitor(n)))).status, 202)
    assert.equal((await instance()(post(reader(99), visitor(99)))).status, 429)
    assert.equal(sent.length, OVERALL_LIMIT)
  })
})

describe("the answer to a sign-up", () => {
  it("is the same for a new address and for one mailed a moment ago", async () => {
    const { instance } = site()
    const read = async (response: Response) => [
      response.status,
      response.headers.get("location"),
      await response.text(),
    ]
    const first = await read(await instance()(postForm("reader@example.org")))
    const second = await read(await instance()(postForm("reader@example.org")))
    assert.deepEqual(first, second)
    assert.equal(first[1], "https://kud.io/newsletter?subscribed=check&lang=en#signup")
  })
  it("sends a form past the limit back with a message the page knows", async () => {
    const { instance } = site()
    const answer = instance()
    for (let n = 0; n < VISITOR_LIMIT; n++) await answer(postForm(reader(n)))
    const response = await answer(postForm(reader(99)))
    assert.equal(response.status, 303)
    const { search } = new URL(response.headers.get("location")!)
    assert.equal(search, "?subscribed=0&reason=busy&lang=en")
    assert.equal(signupStateOf(search), "failed")
  })
  it("says so while email is off, and counts nothing", async () => {
    const limit = () => assert.fail("nothing to count")
    const response = await subscribe(post("reader@example.org"), { config: null, provider: null, limit })
    assert.equal(response.status, 503)
  })
})

describe("when the shared store fails", () => {
  it("keeps the form open, with each instance counting for itself", async () => {
    const { instance, sent } = site(brokenStore)
    const answer = instance()
    for (let n = 0; n < 10; n++) await answer(post(reader(n)))
    assert.equal(sent.length, VISITOR_LIMIT)
  })
  it("keeps the limit per address", async () => {
    const { instance, sent } = site(brokenStore)
    for (let n = 0; n < 10; n++) await instance()(post("reader@example.org"))
    assert.equal(sent.length, 1)
  })
})

describe("what the limits keep", () => {
  it("is neither the address nor the IP, in the store or in the log", async () => {
    const { store, entries } = memoryStore()
    await site(store).instance()(post("reader@example.org"))
    await site(brokenStore).instance()(post("reader@example.org"))
    assert.equal(entries.size, 2)
    assert.ok(logged.length > 0)
    assert.doesNotMatch(JSON.stringify([...entries]) + logged.join(), /reader|example\.org|203\.0\.113/)
    for (const { ttl } of entries.values()) assert.ok(ttl > 0 && ttl <= COUNTER_WINDOW / 1000)
  })
  it("cannot be worked out without the secret", () => {
    const key = addressKey("reader@example.org", SECRET, START)
    assert.match(key, /^[0-9a-f]{64}$/)
    assert.notEqual(key, addressKey("reader@example.org", "other", START))
  })
})
