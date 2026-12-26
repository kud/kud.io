import { getAllPosts, postPath } from "@/lib/blog"
import { dossierPath, getAllDossiers } from "@/lib/dossiers"
import { getProjects, type Project } from "@/lib/projects"
import { getApp, appDisplayName, productUrl } from "@/lib/app"
import { groupByCategory, isAppCategory } from "@/lib/categories"
import { source } from "@/lib/source"
import { getEditions } from "@/lib/newsletter/content"
import { formatEditionDate, LANGS } from "@/lib/newsletter/language"
import { markdownUrl } from "@/lib/newsletter/markdown"

// The llms.txt proposal (https://llmstxt.org): an H1, a blockquote summary, a
// little prose, then H2 sections of `- [name](url): notes` link lists, with
// `## Optional` last for the links an agent may skip. Every list is derived from
// the same catalogue, blog and docs sources the pages render, so it cannot drift.

const SITE = "https://kud.io"
const APPS_HOME = "https://beansontoast.app"

export type LlmsLink = { name: string; url: string; notes?: string | null }
export type LlmsSection = { title: string; links: LlmsLink[] }

export type LlmsDocument = {
  title: string
  summary: string
  details: string[]
  sections: LlmsSection[]
  optional: LlmsLink[]
}

// Link text is markdown, so a bracket in a name would close the link early.
const escapeLinkText = (text: string) => text.replace(/([[\]\\])/g, "\\$1")

// Notes run to the end of the line; a stray newline would start a new list item.
const singleLine = (text: string) => text.replace(/\s+/g, " ").trim()

const renderLink = ({ name, url, notes }: LlmsLink) =>
  notes
    ? `- [${escapeLinkText(name)}](${url}): ${singleLine(notes)}`
    : `- [${escapeLinkText(name)}](${url})`

export const renderLlmsTxt = (doc: LlmsDocument): string => {
  const sections = doc.optional.length
    ? [...doc.sections, { title: "Optional", links: doc.optional }]
    : doc.sections

  return (
    [
      `# ${doc.title}`,
      `> ${singleLine(doc.summary)}`,
      ...doc.details,
      ...sections
        .filter((section) => section.links.length > 0)
        .map((section) =>
          [`## ${section.title}`, ...section.links.map(renderLink)].join("\n"),
        ),
    ].join("\n\n") + "\n"
  )
}

// Docs titles lead with an emoji by house style (it is the sidebar label); in a
// plain-text list it is noise.
const stripLeadingEmoji = (text: string) =>
  text.replace(
    /^\p{Extended_Pictographic}[\p{Extended_Pictographic}\p{Emoji_Component}]*\s*/u,
    "",
  )

const projectPage = (project: Project) => `${SITE}/projects/${project.slug}`

// Apps are linked to where they run, not to their kud.io write-up: a
// beansontoast product's subdomain, else the launchUrl ?? homepage fallback the
// app landing uses for its Launch button.
const toAppLink = (project: Project): LlmsLink => {
  const app = getApp(project.slug)
  return {
    name: appDisplayName(project.slug, app),
    url:
      productUrl(app) ??
      app.launchUrl ??
      project.homepage ??
      projectPage(project),
    notes: app.summary ?? app.tagline ?? project.description,
  }
}

const toProjectLink = (project: Project): LlmsLink => ({
  name: project.name,
  url: projectPage(project),
  notes: project.description,
})

// Authored .mdx only, the test the sitemap uses: a project without docs/ gets a
// generated page that repeats its README, already covered by the project link.
const docsLinks = (): LlmsLink[] =>
  source
    .getPages()
    .filter((page) => page.path.endsWith(".mdx"))
    .map((page) => ({
      name: `${page.slugs[0]}: ${stripLeadingEmoji(page.data.title ?? page.slugs.at(-1) ?? "")}`,
      url: `${SITE}${page.url}`,
      notes: page.data.description,
    }))
    .sort((a, b) => a.url.localeCompare(b.url))

// The opening sentence of a lede: enough to tell one edition from another.
const firstSentence = (text: string | null) =>
  text?.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text ?? null

// Every edition, newest first, once per language, each pointing at its
// Markdown (lib/newsletter/markdown.ts), which opens with reading notes for
// a model.
const newsletterLinks = async (): Promise<LlmsLink[]> =>
  (await getEditions()).flatMap((edition) =>
    LANGS.map((lang) => ({
      name: `${formatEditionDate(edition.date, lang)} (${lang === "fr" ? "français" : "English"})`,
      url: markdownUrl(edition.date, lang),
      notes: firstSentence(edition.lede[lang]),
    })),
  )

export const buildLlmsDocument = async (): Promise<LlmsDocument> => {
  const [projects, posts, allDossiers, editions] = await Promise.all([
    getProjects(),
    getAllPosts(),
    getAllDossiers(),
    newsletterLinks(),
  ])
  // A draft placeholder is not something to point a model at.
  const dossiers = allDossiers.filter((dossier) => !dossier.draft)
  const groups = groupByCategory(projects)

  const apps = groups
    .filter((group) => isAppCategory(group.key))
    .map((group) => ({
      title: group.name,
      links: group.items.map(toAppLink),
    }))

  const catalogue = groups
    .filter((group) => !isAppCategory(group.key))
    .map((group) => ({
      title: group.name,
      links: group.items.map(toProjectLink),
    }))

  const writing = {
    title: "Writing",
    links: posts.map((post) => ({
      name: post.title,
      url: `${SITE}${postPath(post)}`,
      notes: [post.date.slice(0, 10), post.description]
        .filter(Boolean)
        .join(" — "),
    })),
  }

  const dossierLinks = {
    title: "Dossiers",
    links: dossiers.map((dossier) => ({
      name: dossier.title,
      url: `${SITE}${dossierPath(dossier)}`,
      notes: [dossier.dataAsOf && `Data as of ${dossier.dataAsOf}`, dossier.description]
        .filter(Boolean)
        .join(" — "),
    })),
  }

  return {
    title: "kud.io",
    summary:
      "Personal site of Erwann Mest (kud), a systems designer and lead software engineer in London: his writing, a daily news briefing in French and English, and the catalogue of open-source software he builds — web apps, CLIs, MCP servers, coding agent tools, libraries, editor and browser extensions.",
    details: [
      `[beansontoast.app](${APPS_HOME}) is the umbrella for Erwann's web apps; some still run on older addresses, so the Apps section links each one to wherever it runs today. Every other project links to its page on kud.io, which renders the repository's README and, where the project has them, multi-page docs under \`/projects/<slug>/docs\`. Source code lives on GitHub under [kud](https://github.com/kud).`,
      "Project pages and docs are synced from each repository, so the repository is the source of truth when the two disagree.",
      "Each newsletter edition is also plain Markdown at its address plus `.md`, in French (`?lang=fr`) or English (`?lang=en`); the file opens with a short note on how to read it.",
    ],
    sections: [
      ...apps,
      {
        title: "Site",
        links: [
          {
            name: "Home",
            url: SITE,
            notes: "Who Erwann is, his experience and focus.",
          },
          {
            name: "Projects",
            url: `${SITE}/projects`,
            notes: "The full catalogue, grouped by kind.",
          },
          {
            name: "Writing",
            url: `${SITE}/blog`,
            notes: "Notes on systems, tooling, and the trade-offs behind them.",
          },
          ...(dossiers.length > 0
            ? [
                {
                  name: "Dossiers",
                  url: `${SITE}/dossiers`,
                  notes:
                    "In-depth, data-led pieces with charts and maps, each a dated snapshot with its sources.",
                },
              ]
            : []),
          {
            name: "Newsletter",
            url: `${SITE}/newsletter`,
            notes:
              "A daily news briefing in French and English: the latest edition, with every earlier one in the archive.",
          },
          {
            name: "Newsletter archive",
            url: `${SITE}/newsletter/editions`,
            notes: "Every edition by date.",
          },
        ],
      },
      writing,
      ...(dossiers.length > 0 ? [dossierLinks] : []),
      { title: "Newsletter editions", links: editions },
      ...catalogue,
    ],
    optional: [
      { name: "CV (PDF)", url: `${SITE}/cv.pdf` },
      { name: "Writing feed (RSS)", url: `${SITE}/blog/feed.xml` },
      {
        name: "Newsletter feed, French (RSS)",
        url: `${SITE}/newsletter/fr.xml`,
      },
      {
        name: "Newsletter feed, English (RSS)",
        url: `${SITE}/newsletter/en.xml`,
      },
      ...docsLinks(),
    ],
  }
}
