import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { JsonLd } from "@/components/json-ld"
import { RailToc } from "@/components/rail-toc"
import {
  dossierPath,
  getAllDossiers,
  getDossier,
  renderDossier,
} from "@/lib/dossiers"
import { dossierReadingMinutes } from "@/lib/dossiers/reading-time"
import { PERSON_ID, SITE_URL, WEBSITE_ID, person } from "@/lib/json-ld"
import { components } from "../components"
import { IllustrationScript } from "../illustration-script"
import post from "../../blog/[year]/[month]/[day]/[slug]/page.module.css"
import styles from "../dossier.module.css"

type Params = { params: Promise<{ slug: string }> }

// Only the dossiers on disk are real: the slug is looked up, never trusted.
export const dynamicParams = false

export const generateStaticParams = async () =>
  (await getAllDossiers()).map(({ slug }) => ({ slug }))

export const generateMetadata = async ({
  params,
}: Params): Promise<Metadata> => {
  const dossier = await getDossier((await params).slug)
  if (!dossier) return {}

  const url = `${SITE_URL}${dossierPath(dossier)}`
  const images = [`/dossiers/og/${dossier.slug}`]
  return {
    title: `${dossier.title} — kud.io`,
    description: dossier.description || undefined,
    alternates: { canonical: dossierPath(dossier) },
    // A placeholder awaiting its Notion text is not for a search index.
    robots: dossier.draft ? { index: false, follow: false } : undefined,
    openGraph: {
      type: "article",
      url,
      siteName: "kud.io",
      locale: "en_GB",
      title: dossier.title,
      description: dossier.description || undefined,
      publishedTime: dossier.date || undefined,
      modifiedTime: dossier.updated || undefined,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: dossier.title,
      description: dossier.description || undefined,
      images,
    },
  }
}

const DossierPage = async ({ params }: Params) => {
  const dossier = await getDossier((await params).slug)
  if (!dossier) notFound()

  const { node, headings } = await renderDossier(dossier.body, components)
  const url = `${SITE_URL}${dossierPath(dossier)}`

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          "@id": `${url}#dossier`,
          mainEntityOfPage: url,
          url,
          headline: dossier.title,
          description: dossier.description || undefined,
          datePublished: dossier.date || undefined,
          dateModified: dossier.updated || dossier.date || undefined,
          image: `${SITE_URL}/dossiers/og/${dossier.slug}`,
          inLanguage: "en-GB",
          author: { ...person, "@id": PERSON_ID },
          publisher: { "@id": PERSON_ID },
          isPartOf: { "@id": WEBSITE_ID },
        }}
      />
      <article>
        <p className={styles.eyebrow}>Dossier</p>
        <h1 className={post.title}>{dossier.title}</h1>
        <div className={post.meta}>
          {dossier.dataAsOf && (
            <span className={styles.asOf}>Data as of {dossier.dataAsOf}</span>
          )}
          <span>
            {[dossier.date, `${dossierReadingMinutes(dossier.body)} min`]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </div>
        {dossier.draft && (
          <p className={styles.draft} role="note">
            <strong>Draft.</strong> Placeholder text standing in until the
            piece is published from Notion. The charts are real components,
            drawn from the data in the repository, and the illustrations are
            rendered figures.
          </p>
        )}
        <div className={`${post.body} ${styles.body}`}>{node}</div>
        <IllustrationScript />
      </article>
      <div className={styles.rail}>
        <RailToc
          key={dossier.slug}
          items={headings.map((heading, index) => ({
            url: `#${heading.id}`,
            title: (
              <>
                <span className={styles.railNumber}>
                  {String(index + 1).padStart(2, "0")}
                </span>
                {heading.text}
              </>
            ),
          }))}
        />
      </div>
    </>
  )
}

export default DossierPage
