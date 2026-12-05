import type { Metadata } from "next"
import { InkLink as Link } from "@/components/ink-link"
import { dossierPath, getAllDossiers } from "@/lib/dossiers"
import { DOSSIERS_COPY } from "@/lib/section-copy"
import styles from "./dossiers.module.css"

const TITLE = `${DOSSIERS_COPY.title} — kud.io`

export const metadata: Metadata = {
  title: TITLE,
  description: DOSSIERS_COPY.description,
  alternates: { canonical: "/dossiers" },
  openGraph: {
    type: "website",
    url: "https://kud.io/dossiers",
    siteName: "kud.io",
    locale: "en_GB",
    title: TITLE,
    description: DOSSIERS_COPY.description,
  },
  twitter: { title: TITLE, description: DOSSIERS_COPY.description },
}

const DossiersIndexPage = async () => {
  const dossiers = await getAllDossiers()

  return (
    <>
      <h1 className={styles.heading}>{DOSSIERS_COPY.title}</h1>
      <p className={styles.lead}>{DOSSIERS_COPY.description}</p>
      {dossiers.length === 0 ? (
        <p className={styles.empty}>
          Nothing published yet. The first dossier is on its way.
        </p>
      ) : (
        <ol className={styles.list}>
          {dossiers.map((dossier, index) => (
            <li key={dossier.slug}>
              <span className={styles.number}>
                {String(dossiers.length - index).padStart(2, "0")}
              </span>
              <div>
                <h2>
                  <Link href={dossierPath(dossier)}>{dossier.title}</Link>
                </h2>
                {dossier.description && <p>{dossier.description}</p>}
                <p className={styles.meta}>
                  {dossier.dataAsOf && <span>Data as of {dossier.dataAsOf}</span>}
                  {dossier.draft && <span className={styles.draft}>Draft</span>}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </>
  )
}

export default DossiersIndexPage
