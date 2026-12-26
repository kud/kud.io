// Waits until an edition is Ready in Notion, then says so. Read only: the
// publication run (.github/workflows/newsletter.yml) parses, validates and
// publishes. When to look and when to stop is in lib/newsletter/handoff.ts.
//
//   node scripts/newsletter-handoff.js
//
// In Actions it writes `ready=true|false` for the next step. Exit 1 when
// Notion cannot be read.

import { appendFileSync } from "node:fs"
// The package is CommonJS and Node cannot see `Client` as a named export.
import notionClient from "@notionhq/client"
import { waitForReady } from "../lib/newsletter/handoff.ts"
import { redact } from "../lib/newsletter/safety.ts"

const token = process.env.NOTION_TOKEN
const databaseId = process.env.NOTION_NEWSLETTER_DATABASE_ID

const fail = (message) => {
  console.error(`newsletter: ${message}`)
  process.exit(1)
}

if (!token || !databaseId) fail("NOTION_TOKEN and NOTION_NEWSLETTER_DATABASE_ID must be set")

const client = new notionClient.Client({ auth: token })
let dataSourceId

const readyDates = async () => {
  if (!dataSourceId) {
    const database = await client.databases.retrieve({ database_id: databaseId })
    dataSourceId = database.data_sources?.[0]?.id
    if (!dataSourceId) throw new Error("newsletter database exposes no data source")
  }
  const { results } = await client.dataSources.query({
    data_source_id: dataSourceId,
    filter: { property: "Status", select: { equals: "Ready" } },
  })
  return results.map((page) => page.properties?.Date?.date?.start?.slice(0, 10)).filter(Boolean)
}

try {
  const dates = await waitForReady({
    look: readyDates,
    now: Date.now,
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    log: (message) => console.log(`newsletter: ${message}`),
  })
  console.log(dates.length ? `newsletter ${dates.join(" ")}: Ready` : "newsletter: nothing Ready")
  if (process.env.GITHUB_OUTPUT)
    appendFileSync(process.env.GITHUB_OUTPUT, `ready=${dates.length > 0}\n`)
} catch (error) {
  fail(redact(error?.message ?? String(error), 300))
}
