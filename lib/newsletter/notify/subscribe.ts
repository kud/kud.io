// Step one of the double opt-in: take an address and a language, mail a signed
// confirm link, keep neither. Nobody is subscribed until the link is clicked
// (app/api/newsletter/confirm), so a typo or someone else's address costs one
// email, not a subscription.
//
// Accepts JSON (the page's script) or a plain form post (no JS), and answers
// each in kind: JSON gets JSON, a form gets a 303 back to /newsletter. The
// answer never says anything about the address: it is the same whether that
// address is new, already subscribed or was mailed a moment ago. "busy" depends
// only on the visitor and on the site's own ceiling.

import { SITE_URL, type EmailConfig } from "./config.ts"
import { OVERALL_LIMIT, VISITOR_LIMIT, addressKey, visitorKey, type Limiter } from "./limit.ts"
import type { NewsletterProvider } from "./provider.ts"
import { buildConfirmEmail } from "./teaser.ts"
import { langOf, normaliseEmail, signConfirmToken } from "./token.ts"

// A field real readers never see. Bots that fill every input fill this one.
const HONEYPOT = "website"

type Outcome = "pending" | "invalid" | "busy" | "unavailable" | "failed"

const STATUS: Record<Outcome, number> = {
  pending: 202,
  invalid: 400,
  busy: 429,
  unavailable: 503,
  failed: 502,
}

export type SubscribeDeps = {
  config: EmailConfig | null
  provider: Pick<NewsletterProvider, "sendTransactional"> | null
  limit: Limiter
}

const readBody = async (request: Request) => {
  const type = request.headers.get("content-type") ?? ""
  if (type.includes("application/json")) {
    const json = await request.json().catch(() => ({}))
    return { form: false, fields: (json ?? {}) as Record<string, unknown> }
  }
  const data = await request.formData().catch(() => null)
  return { form: true, fields: data ? Object.fromEntries(data.entries()) : {} }
}

const answer = (form: boolean, outcome: Outcome, lang: string) => {
  if (!form) return Response.json({ status: outcome }, { status: STATUS[outcome] })
  const query = outcome === "pending" ? "subscribed=check" : `subscribed=0&reason=${outcome}`
  return Response.redirect(`${SITE_URL}/newsletter?${query}&lang=${lang}#signup`, 303)
}

export const subscribe = async (request: Request, { config, provider, limit }: SubscribeDeps) => {
  const { form, fields } = await readBody(request)
  const lang = langOf(fields.lang)

  // Pretend it worked: telling a bot it was caught only teaches it.
  if (typeof fields[HONEYPOT] === "string" && fields[HONEYPOT].trim())
    return answer(form, "pending", lang)

  if (!config || !provider) return answer(form, "unavailable", lang)

  const email = normaliseEmail(fields.email)
  if (!email) return answer(form, "invalid", lang)

  const secret = config.NEWSLETTER_SIGNING_SECRET
  const allowed = await limit([
    { key: visitorKey(request.headers, secret), limit: VISITOR_LIMIT },
    { key: "overall", limit: OVERALL_LIMIT },
  ])
  if (!allowed) return answer(form, "busy", lang)

  const token = signConfirmToken(email, lang, secret)
  // Always the production origin, never the request's Host: a forged Host
  // header must not be able to put its own link in our mail.
  const confirmUrl = `${SITE_URL}/api/newsletter/confirm?token=${encodeURIComponent(token)}`
  try {
    await provider.sendTransactional(
      email,
      buildConfirmEmail(lang, confirmUrl),
      addressKey(email, secret),
    )
  } catch (error) {
    console.error(`newsletter subscribe: ${(error as Error).message}`)
    return answer(form, "failed", lang)
  }
  return answer(form, "pending", lang)
}
