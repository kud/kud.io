import type { Metadata } from "next"
import { InkLink as Link } from "@/components/ink-link"
import styles from "../newsletter.module.css"

// What the newsletter pages remember about a reader, in plain words. British
// English only: it describes the site, not an edition. Keep it true to
// lang-switch.tsx, reader-preferences.tsx and the theme picker.

const TITLE = "Newsletter privacy"
const DESCRIPTION =
  "What the kud.io newsletter pages remember, and where it is kept."

export const metadata: Metadata = {
  title: `${TITLE} — kud.io`,
  description: DESCRIPTION,
  alternates: { canonical: "/newsletter/privacy" },
  openGraph: {
    type: "website",
    url: "https://kud.io/newsletter/privacy",
    siteName: "kud.io",
    locale: "en_GB",
    title: `${TITLE} — kud.io`,
    description: DESCRIPTION,
  },
}

export const dynamic = "force-static"

const Page = () => (
  <article className={styles.note} lang="en-GB">
    <p className={styles.kicker}>Newsletter</p>
    <h1 className={styles.title}>Privacy</h1>
    <p className={styles.lede}>
      The newsletter pages ask you for nothing, and add no analytics and no
      tracking cookies.
    </p>

    <h2>What they remember</h2>
    <p>
      A few choices, kept in your own browser: the language you read in, so the
      right edition opens next time, your reading preferences (typeface, size,
      width) and the theme you picked.
    </p>

    <p>
      <Link href="/newsletter">Back to the newsletter</Link>
    </p>
  </article>
)

export default Page
