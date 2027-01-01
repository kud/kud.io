import type { Metadata } from "next"
import { SiteFooter } from "@/components/site-footer"
import { AvatarImage } from "@/components/avatar-image"
import { BackLink } from "@/components/back-link"
import { ThemePicker } from "@/components/theme-picker"
import { ThemeScopeScript } from "@/components/scoped-theme"
import { getProjects } from "@/lib/projects"
import { getEcosystems } from "@/lib/ecosystems"
import { getIcons, isTiledIcon } from "@/lib/icons"
import { getApp, appDisplayName, isProduct } from "@/lib/app"
import { getListedApps } from "@/lib/listed-apps"
import { isAppCategory, groupByCategory } from "@/lib/categories"
import { Blueprint } from "@/components/blueprint"
import {
  GitHubIcon,
  LinkedInIcon,
  BlueskyIcon,
} from "@/components/social-icons"
import { ProjectList, type ReleaseSummary } from "@/components/project-list"
import { MorphArrival } from "@/components/morph-arrival"
import { getRelease, releaseAge } from "@/lib/release"
import { releasesBestEffort } from "@/lib/release-policy"
import { Contributions } from "@/components/contributions"
import { ProjectsTop } from "@/components/projects-top"
import { PINNED, RECENT_COUNT } from "@/lib/pinned"
import { PROJECTS_COPY } from "@/lib/section-copy"
import styles from "./page.module.css"

const TITLE = `${PROJECTS_COPY.title} — Erwann Mest`

// Its own canonical URL and copy for the unfurl; the card is the file-based
// opengraph-image.tsx beside this page.
export const metadata: Metadata = {
  title: TITLE,
  description: PROJECTS_COPY.description,
  alternates: { canonical: "/projects" },
  openGraph: {
    type: "website",
    url: "https://kud.io/projects",
    siteName: "kud.io",
    locale: "en_GB",
    title: TITLE,
    description: PROJECTS_COPY.description,
  },
  twitter: { title: TITLE, description: PROJECTS_COPY.description },
}

// Static, rebuilt daily by the deploy workflow; ISR used up the free tier's writes.
export const revalidate = false

const AVATAR = "/avatar/erwann-mest-312.webp"

const ProjectsIndex = async () => {
  const [projects, icons] = await Promise.all([getProjects(), getIcons()])
  // Every project on /projects — apps, products and tools alike — uses kud.io's
  // unified flat SVG catalogue mark (public/icons/<slug>.svg), falling back to
  // app.icon only if a new app does not have one yet.
  const overlaid = projects.map((project) => {
    if (isAppCategory(project.category)) {
      const app = getApp(project.slug)
      // A beansontoast product moves into its own section, whose tiles open
      // its engineering record on kud.io rather than the app itself.
      const product = isProduct(app)
      return {
        ...project,
        category: product ? "product" : project.category,
        description: (product ? app.summary : null) ?? project.description,
        name: appDisplayName(project.slug, app),
        icon: icons[project.slug] ?? app.icon ?? null,
        accent: app.accent ?? null,
      }
    }
    return { ...project, icon: icons[project.slug] ?? project.icon ?? null }
  })
  const projectSlugs = new Set(projects.map((project) => project.slug))

  // Fetched here, never in the client list: one map of slug to release, with
  // freshness decided on the server so the client never disagrees with it.
  const [releaseEntries, withIcons, listed] = await Promise.all([
    Promise.all(
      projects.map(async (project) => {
        const release = await getRelease(project.slug)
        if (!release) return null
        const age = releaseAge(release.publishedAt)
        return [
          project.slug,
          {
            version: release.version,
            publishedAt: release.publishedAt,
            fresh: age?.fresh ?? false,
            age: age?.label ?? null,
          },
        ] as const
      }),
    ),
    Promise.all(
      overlaid.map(async (project) => ({
        ...project,
        iconTiled: await isTiledIcon(project.icon),
      })),
    ),
    // Live apps with no public source join their section here: no release lookup,
    // no pin, and a page only when they carry a record (lib/listed-apps.ts).
    Promise.all(
      getListedApps()
        .filter((app) => !projectSlugs.has(app.slug))
        .map(async (app) => {
          const icon = icons[app.slug] ?? app.icon ?? null
          return { ...app, icon, iconTiled: await isTiledIcon(icon) }
        }),
    ),
  ])
  const releases: Record<string, ReleaseSummary> = Object.fromEntries(
    releaseEntries.filter((entry) => entry !== null),
  )
  // Releases come from content/projects/repo-facts.json (written by the sync)
  // and the npm registry; only a repo the sync has not seen yet asks GitHub.
  // None at all means a source refused us or the file is missing, not that
  // nothing was ever released: throwing keeps
  // the last good render on a background revalidation instead of replacing it
  // with an empty "Recently released" column, and fails a build loudly.
  //
  // The content refresh and the newsletter build the site only to prove the
  // new content does not break it, then hand over to the deploy, which builds
  // again with a token. Those guard builds set RELEASES_BEST_EFFORT: a GitHub
  // outage must not hold back an unrelated post or edition, and nothing they
  // render ships. They still say so: the workflow turns this line into a
  // warning. A Vercel preview is best-effort too: it builds with no token,
  // against GitHub's shared anonymous limit, and nothing it renders ships. A
  // production build is neither, so production keeps its last good deployment
  // instead of shipping an empty column.
  if (projects.length > 0 && Object.keys(releases).length === 0) {
    if (!releasesBestEffort(process.env)) {
      throw new Error("No release could be read from GitHub (rate limit?)")
    }
    console.log("releases-unavailable: no release could be read from GitHub, rendered without them")
  }
  const groups = groupByCategory([...withIcons, ...listed])
  // Ecosystems are an orthogonal facet: families spanning several categories
  // (qobuz lib + CLI + MCP). Derived from the same projects, surfaced as tiles
  // that filter the grid rather than as their own section.
  const ecosystems = getEcosystems(withIcons, icons)
  // Pins first, in their own order. "Recently released" is the latest
  // release date, never the last push: pushes include dependency bumps and
  // fleet-wide sweeps, so most repos would read as fresh on any given day. A
  // pinned project is not repeated in the recent list.
  const pinned = PINNED.map((slug) =>
    withIcons.find((p) => p.slug === slug),
  ).filter((p) => p !== undefined)
  const recent = withIcons
    .filter((p) => !PINNED.includes(p.slug))
    .flatMap((p) => {
      const release = releases[p.slug]
      return release?.publishedAt
        ? [{ ...p, release: { ...release, publishedAt: release.publishedAt } }]
        : []
    })
    .sort((a, b) => b.release.publishedAt.localeCompare(a.release.publishedAt))
    .slice(0, RECENT_COUNT)

  return (
    <main
      className={styles.page}
      data-ground="dusk"
      data-theme="system"
      data-theme-scope
      suppressHydrationWarning
    >
      <ThemeScopeScript />
      <ThemePicker className="dusk-picker-top" />
      <header className={styles.hero}>
        <Blueprint className={styles.blueprint} />
        <BackLink href="/" className={styles.back}>
          ← kud.io
        </BackLink>
        <div className={styles.heroInner}>
          <BackLink
            href="/"
            className={styles.avatarLink}
            aria-label="kud.io home"
          >
            <AvatarImage
              src={AVATAR}
              alt="Erwann Mest"
              width={148}
              height={148}
              className={styles.avatar}
            />
          </BackLink>
          <h1 className={styles.title}>
            Projects <span className={styles.titleBy}>by kud</span>
          </h1>
          <p className={styles.intro}>
            Everything I&apos;ve built, in two kinds. <strong>Products</strong>{" "}
            are apps for everyone, published under{" "}
            <a href="https://beansontoast.app/">beansontoast</a>: you use them
            there, and here is how each one is made. <strong>Tools</strong> are
            for people who make software: command-line apps, MCP servers,
            libraries and extensions, all open source, with their documentation
            on this site.
          </p>
          <div className={styles.social}>
            <a href="https://github.kud.io/" target="_blank" rel="noreferrer">
              <GitHubIcon />
              GitHub
            </a>
            <span className={styles.sep}>·</span>
            <a href="https://linkedin.kud.io/" target="_blank" rel="noreferrer">
              <LinkedInIcon />
              LinkedIn
            </a>
            <span className={styles.sep}>·</span>
            <a href="https://bsky.kud.io" target="_blank" rel="noreferrer">
              <BlueskyIcon />
              Bluesky
            </a>
          </div>
          {projects.length > 0 ? (
            <p className={styles.count}>
              <span className={styles.countNumber}>{projects.length}</span> projects · slow-cooked, with precision
            </p>
          ) : null}
        </div>
      </header>

      <ProjectsTop pinned={pinned} recent={recent} />

      {groups.length === 0 ? (
        <p className={styles.empty}>
          No projects tagged <code>kud-site</code> yet.
        </p>
      ) : (
        <ProjectList
          groups={groups}
          ecosystems={ecosystems}
          releases={releases}
        >
          <Contributions />
        </ProjectList>
      )}
      <MorphArrival />
      <SiteFooter className={styles.footer} />
    </main>
  )
}

export default ProjectsIndex
