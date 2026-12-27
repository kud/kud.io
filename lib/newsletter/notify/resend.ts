// Resend, through its REST API with plain fetch: four endpoints don't earn an
// SDK dependency. Checked against Resend's API reference on 2026-11-14, when
// Audiences had become Segments:
//
//   POST /contacts                                  create, with `segments`
//   POST /contacts/{id or email}/segments/{segment} add an existing contact
//   PATCH /contacts/{id or email}                   clear `unsubscribed`
//   POST /emails                                    transactional, with an
//                                                   Idempotency-Key header
//   GET  /broadcasts?limit=100&after=…              list, items carry `name`
//   POST /broadcasts {segment_id, …, send: true}    create and send at once
//
// Not documented there, so handled defensively rather than assumed:
// - what POST /contacts answers for an address that already exists. Any
//   non-2xx falls through to "add to segment, then resubscribe", which is
//   right whether the contact exists or the create failed for another reason
//   (and if it truly failed, the add fails too and that error surfaces).
// - whether broadcasts carry a List-Unsubscribe header. Resend's broadcast
//   guide says it adds one; the API page is silent. Every message also carries
//   the visible {{{RESEND_UNSUBSCRIBE_URL}}} link, which is the part we control.

import type { Lang } from "../sections.ts"
import { redact } from "../safety.ts"
import type { NewsletterProvider } from "./provider.ts"

const API = "https://api.resend.com"

type Fetch = typeof fetch

export type ResendOptions = {
  apiKey: string
  from: string
  segments: Record<Lang, string>
  fetch?: Fetch
}

// Plain fields, not constructor parameter properties: the sync script imports
// this file through Node's type stripping, which refuses those.
export class ResendError extends Error {
  readonly status: number
  readonly operation: string
  readonly code: string | undefined
  constructor(status: number, operation: string, detail: string, code?: string) {
    // Resend's error bodies echo the request at most; redact() still runs so
    // an address or a key-shaped string never reaches a log or Notion.
    super(`resend ${operation}: ${status} ${redact(detail, 160)}`)
    this.status = status
    this.operation = operation
    this.code = code
  }
}

// Both mean "this key already has its email". Every confirm link is dated, so
// a second send never repeats the first one's body and gets the first code;
// the other one is two sends at the same moment.
const ALREADY_SENT = new Set(["invalid_idempotent_request", "concurrent_idempotent_requests"])

export const createResendProvider = (options: ResendOptions): NewsletterProvider => {
  const doFetch = options.fetch ?? fetch

  const call = async (
    operation: string,
    method: string,
    path: string,
    body?: unknown,
    headers: Record<string, string> = {},
  ) => {
    const response = await doFetch(`${API}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${options.apiKey}`,
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const text = await response.text()
    if (!response.ok) {
      let detail = text
      let code: string | undefined
      try {
        const error = JSON.parse(text)
        detail = error?.message ?? text
        code = error?.name
      } catch {}
      throw new ResendError(response.status, operation, String(detail), code)
    }
    return text ? JSON.parse(text) : {}
  }

  return {
    unsubscribePlaceholder: "{{{RESEND_UNSUBSCRIBE_URL}}}",

    async addSubscriber(email, lang) {
      const segment = options.segments[lang]
      try {
        await call("create contact", "POST", "/contacts", {
          email,
          unsubscribed: false,
          segments: [{ id: segment }],
        })
        return
      } catch (error) {
        if (!(error instanceof ResendError) || error.status >= 500) throw error
      }
      const contact = encodeURIComponent(email)
      await call("add to segment", "POST", `/contacts/${contact}/segments/${segment}`)
      // A reader who once unsubscribed and now confirms again has asked, twice,
      // to be back.
      await call("resubscribe", "PATCH", `/contacts/${contact}`, { unsubscribed: false })
    },

    async sendTransactional(to, message, idempotencyKey) {
      const body = {
        from: options.from,
        to: [to],
        subject: message.subject,
        html: message.html,
        text: message.text,
      }
      try {
        await call("send email", "POST", "/emails", body, { "Idempotency-Key": idempotencyKey })
      } catch (error) {
        if (error instanceof ResendError && ALREADY_SENT.has(error.code ?? "")) return
        throw error
      }
    },

    async hasCampaign(name) {
      let after: string | undefined
      for (let page = 0; page < 50; page++) {
        const query = `?limit=100${after ? `&after=${encodeURIComponent(after)}` : ""}`
        const list = await call("list broadcasts", "GET", `/broadcasts${query}`)
        const data: Array<{ id: string; name?: string | null }> = list.data ?? []
        if (data.some((b) => b.name === name)) return true
        if (!list.has_more || data.length === 0) return false
        after = data[data.length - 1].id
      }
      // Five thousand broadcasts without an answer: refuse to guess "no".
      throw new Error("resend list broadcasts: too many pages to be sure")
    },

    async sendCampaign(name, lang, message) {
      await call("send broadcast", "POST", "/broadcasts", {
        segment_id: options.segments[lang],
        from: options.from,
        subject: message.subject,
        html: message.html,
        text: message.text,
        name,
        send: true,
      })
    },
  }
}
