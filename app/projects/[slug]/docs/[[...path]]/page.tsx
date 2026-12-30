import type { Metadata, ResolvingMetadata } from "next"
import { notFound, redirect } from "next/navigation"
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
} from "fumadocs-ui/layouts/docs/page"
import { createRelativeLink } from "fumadocs-ui/mdx"
import { source } from "@/lib/source"
import { getProject } from "@/lib/projects"
import { docsPageTitle, projectShare } from "@/lib/project-share"
import { getMDXComponents } from "@/components/mdx"

type Params = { slug: string; path?: string[] }

const resolvePage = (slug: string, path?: string[]) =>
  source.getPage([slug, "docs", ...(path ?? [])])

const Page = async ({ params }: { params: Promise<Params> }) => {
  const { slug, path } = await params
  // README-as-landing projects (kud-site-readme) have no separate docs.
  const project = await getProject(slug)
  if (project?.readmeLanding) redirect(`/projects/${slug}`)
  const page = resolvePage(slug, path)
  if (!page) notFound()

  const MDX = page.data.body

  return (
    // Keyed by path so each page mounts afresh and its entrance replays.
    <DocsPage
      key={(path ?? []).join("/")}
      toc={page.data.toc}
      full={page.data.full}
    >
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      <DocsBody>
        <MDX
          components={getMDXComponents({
            a: createRelativeLink(source, page),
          })}
        />
      </DocsBody>
    </DocsPage>
  )
}

export default Page

export const generateStaticParams = () =>
  source.getPages().map((page) => {
    const [slug, , ...rest] = page.slugs
    return { slug, path: rest }
  })

export const generateMetadata = async (
  { params }: { params: Promise<Params> },
  parent: ResolvingMetadata,
): Promise<Metadata> => {
  const { slug, path } = await params
  const page = resolvePage(slug, path)
  if (!page) notFound()

  const [project, resolvedParent] = await Promise.all([
    getProject(slug),
    parent,
  ])
  const share = project ? projectShare(project) : null
  const name = share?.name ?? slug
  const own = docsPageTitle(page.data.title, name)
  const title = own ? `${own} — ${name} docs` : `${name} docs — Erwann Mest`
  const description = page.data.description ?? share?.summary ?? undefined
  const rest = path?.length ? `/${path.join("/")}` : ""
  const url = `https://kud.io/projects/${slug}/docs${rest}`
  // Docs pages share their project's card (app/projects/[slug]/opengraph-image),
  // at the same hashed URL the project page lists, so a share hits one cached
  // image. Carried over explicitly: this page's own openGraph replaces the
  // inherited one, images included. One card per docs page cost ~430 prerender
  // entries, each re-seeded and refilled through ISR on every deploy.
  const images = resolvedParent.openGraph?.images ?? []
  // A project with no authored docs still renders a generated index that
  // re-shows its README (the sitemap leaves it out for that reason), so its
  // canonical is the project's own landing rather than a second copy.
  const canonical = page.path.endsWith(".mdx")
    ? `/projects/${slug}/docs${rest}`
    : `/projects/${slug}`

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "article",
      url,
      siteName: "kud.io",
      locale: "en_GB",
      title,
      description,
      images,
    },
    // No images here: Next fills twitter's from openGraph's.
    twitter: { card: "summary_large_image", title, description },
  }
}

// Unknown doc paths 404 without a write: crawlers probing made-up paths each cost one.
export const dynamicParams = false
