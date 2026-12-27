// The sign-up form's address. What it does, and how much it may send, is in
// lib/newsletter/notify/{subscribe,limit}.ts.

import { getCache } from "@vercel/functions"
import { createLimiter, emailConfig, providerFromEnv, subscribe } from "@/lib/newsletter/notify"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Vercel's runtime cache: free, shared by the instances of a region (this
// project runs in one), and namespaced because every project shares it.
const limit = createLimiter({ store: getCache({ namespace: "kud-io-signup" }) })

export const POST = (request: Request) =>
  subscribe(request, { config: emailConfig(), provider: providerFromEnv(), limit })
