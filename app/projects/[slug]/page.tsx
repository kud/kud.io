import { type CSSProperties } from "react"
import { RailToc } from "@/components/rail-toc"
import { InfoboxFit } from "@/components/infobox-fit"
import { SiteFooter } from "@/components/site-footer"
import { ButtonIcon } from "@/components/button-icon"
import type { Metadata } from "next"
import { InkLink as Link } from "@/components/ink-link"
import { MorphLink } from "@/components/morph-link"
import { IllustrationSlot } from "@/components/illustration-slot"
import { coverOf } from "@/lib/cover"
import { notFound } from "next/navigation"
import { MDXRemote } from "next-mdx-remote/rsc"
import { DocsBody } from "fumadocs-ui/layouts/docs/page"
import { getProject, getProjects, type Project } from "@/lib/projects"
import { getListedRecords } from "@/lib/listed-apps"
import {
  getApp,
  appDisplayName,
  isProduct,
  productHost,
  productUrl,
  type AppMeta,
} from "@/lib/app"
import { getAllPosts } from "@/lib/blog"
import { postPath } from "@/lib/blog-path"
import { isAppCategory, typeFor } from "@/lib/categories"
import { ecosystemName } from "@/lib/ecosystems"
import { ProjectFamily, type FamilyMember } from "@/components/project-family"
import { frameworksOf, getPackageFacts } from "@/lib/package-facts"
import { getLandingMdx } from "@/lib/landings"
import { projectShare } from "@/lib/project-share"
import { getProjectReadme, projectDocsHref } from "@/lib/source"
import { demoPath } from "@/lib/demos.mjs"
// Bundled rather than read from disk, so a revalidating function still has it.
import demos from "@/content/projects/demos.json"
import { getIcons, isTiledIcon } from "@/lib/icons"
import { postsAboutProject } from "@/lib/post-project-links"
import { ProjectPosts } from "@/components/project-posts"
import { landingComponentsFor } from "@/components/landing-kit"
import { getMDXComponents } from "@/components/mdx"
import { getRelease, releaseAge, type Release } from "@/lib/release"
import { ThemePicker } from "@/components/theme-picker"
import { ThemeScopeScript } from "@/components/scoped-theme"
import {
  ReadmeInfobox,
  RecordSheet,
  RecordTimeline,
} from "@/components/product-record"
import styles from "./page.module.css"

// The release pill says how old the latest version is, so the deploy workflow rebuilds the site daily; ISR used up the free tier's writes.
export const revalidate = false

// Unknown slugs 404 without a write: crawlers probing made-up paths each cost one.
export const dynamicParams = false

// Listed apps with a record (lib/listed-apps.ts) have a page but no tagged repo.
export const generateStaticParams = async () =>
  [...(await getProjects()), ...getListedRecords()].map((project) => ({
    slug: project.slug,
  }))

export const generateMetadata = async ({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> => {
  const { slug } = await params
  const project = await getProject(slug)
  if (!project) return { title: slug }
  const share = projectShare(project)
  const title = `${share.name} — Erwann Mest`
  const description = share.summary ?? undefined
  // The opengraph-image.tsx in this segment is attached by Next automatically,
  // and Next fills twitter's image from it (no twitter-image.tsx: it doubled
  // every card's prerender entry for the same PNG). Here we just override the
  // canonical URL so the share card points at the project, not the site root.
  // openGraph replaces the root's whole, so siteName and locale are restated.
  return {
    title,
    description,
    alternates: { canonical: `/projects/${slug}` },
    openGraph: {
      type: "article",
      url: `https://kud.io/projects/${slug}`,
      siteName: "kud.io",
      locale: "en_GB",
      title,
      description,
    },
    // Restated: this twitter object replaces the root's, card type included.
    twitter: { card: "summary_large_image", title, description },
  }
}

// Every page with docs offers them twice: in the hero, and again where the
// concise page ends, for the reader who finished it and wants more.
const DocsButton = ({ href, lead }: { href: string; lead?: boolean }) => (
  <Link href={href} className={lead ? styles.lead : styles.secondary}>
    <ButtonIcon name="docs" />
    Documentation →
  </Link>
)

// A hosted demo (content/projects/demos.json) is served on this site by a
// rewrite, so it is a plain anchor: client-side navigation cannot reach it.
const DemoButton = ({ href }: { href: string }) => (
  <a href={href} className={styles.secondary}>
    <ButtonIcon name="web" />
    Live demo →
  </a>
)

const DocsCta = ({ href }: { href: string }) => (
  <div className={styles.landingCta}>
    <Link href={href} className={styles.lead}>
      Read the documentation →
    </Link>
  </div>
)

// App landing — for `kud-site-app` web apps. Icon-first hero (the squircle morphs
// in from the launcher tile), a prominent Launch button to the live deployment,
// and the why/how story plus features pulled from app.json.
const AppLanding = ({ project }: { project: Project }) => {
  const app = getApp(project.slug)
  const name = appDisplayName(project.slug, app)
  const launchUrl = app.launchUrl ?? project.homepage
  const launchLabel = app.launchLabel ?? "Launch app"
  const tagline = app.tagline ?? project.description
  const docsHref = projectDocsHref(project)
  // SVG icons are glyphs — contain them on the tinted glass; raster icons are
  // full app-icon art, so they fill the squircle edge to edge.
  const bleed = Boolean(app.icon && !app.icon.endsWith(".svg"))
  const accentStyle = app.accent
    ? ({ "--app-accent": app.accent } as CSSProperties)
    : undefined

  return (
    <div className={styles.appLanding} style={accentStyle}>
      <section className={styles.appHero}>
        <div className={styles.heroGrid} />
        {/* Anchor back to the Apps row so the icon morphs into its visible tile,
            rather than landing on the hero with the tile off-screen. */}
        <MorphLink
          href="/projects#apps"
          slug={project.slug}
          className={styles.back}
        >
          ← Projects
        </MorphLink>
        <div className={styles.appHeroContent}>
          {app.icon ? (
            <span
              className={styles.appIconLarge}
              style={{ viewTransitionName: `app-icon-${project.slug}` }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className={styles.appIconImg}
                src={app.icon}
                alt=""
                data-bleed={bleed}
              />
            </span>
          ) : null}
          <h1
            className={styles.appTitle}
            style={{ viewTransitionName: `project-${project.slug}` }}
          >
            {name}
          </h1>
          {tagline ? <p className={styles.tagline}>{tagline}</p> : null}
          <div className={`${styles.actions} warm-hero-actions`}>
            {launchUrl ? (
              <a
                href={launchUrl}
                className={styles.launch}
                target="_blank"
                rel="noreferrer"
              >
                <ButtonIcon name="web" />
                {launchLabel} →
              </a>
            ) : null}
            <a
              href={project.repoUrl}
              className={styles.secondary}
              target="_blank"
              rel="noreferrer"
            >
              <ButtonIcon name="github" />
              GitHub ↗
            </a>
            {docsHref ? <DocsButton href={docsHref} /> : null}
          </div>
          {app.stack.length > 0 ? (
            <ul className={styles.stack}>
              {app.stack.map((tech) => (
                <li key={tech}>{tech}</li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>

      {app.screenshots.length > 0 ? (
        <section className={styles.section}>
          <div className={styles.shots} data-count={app.screenshots.length}>
            {app.screenshots.map((src, index) => (
              <div key={src} className={styles.shot}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={`${project.name} screenshot ${index + 1}`}
                  loading="lazy"
                />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {app.why ? (
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <span className={styles.eyebrow}>Why I built it</span>
          </div>
          <div className={styles.prose}>
            <p>{app.why}</p>
          </div>
        </section>
      ) : null}

      {app.how ? (
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <span className={styles.eyebrow}>How it&apos;s built</span>
          </div>
          <div className={styles.prose}>
            <p>{app.how}</p>
          </div>
        </section>
      ) : null}

      {app.features.length > 0 ? (
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <span className={styles.eyebrow}>Features</span>
            <h2 className={styles.sectionTitle}>What&apos;s inside</h2>
          </div>
          <div className={styles.features}>
            {app.features.map((feature) => (
              <div key={feature.title} className={styles.feature}>
                <span className={styles.featureMark} />
                <h3>{feature.title}</h3>
                {feature.description ? <p>{feature.description}</p> : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {docsHref ? (
        <section className={styles.section}>
          <DocsCta href={docsHref} />
        </section>
      ) : null}

      {launchUrl ? (
        <section className={styles.ctaSection}>
          <div>
            <h2 className={styles.ctaTitle}>{app.ctaTitle ?? `Try ${name}`}</h2>
            <p className={styles.ctaSub}>
              {app.ctaSubtitle ?? "Free, and runs right in your browser."}
            </p>
            <a
              href={launchUrl}
              className={styles.launch}
              target="_blank"
              rel="noreferrer"
            >
              <ButtonIcon name="web" />
              {launchLabel} →
            </a>
          </div>
          {project.topics.length > 0 ? (
            <ul className={styles.topics}>
              {project.topics.map((topic) => (
                <li key={topic}>{topic}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}
    </div>
  )
}

// Product record — for a beansontoast product. The product's own page, at its
// beansontoast.app subdomain, sells it; this one is the record of what Erwann
// built: the hero with the project's timeline beside the buttons, then the
// story (screenshot, what it is, how it works, decisions, writing) next to an
// infobox holding every other fact. Each fact lives in one place: time and
// terms in the hero, the rest in the infobox.
const ProductRecord = async ({ project }: { project: Project }) => {
  const app = getApp(project.slug)
  const name = appDisplayName(project.slug, app)
  const url = productUrl(app)
  const host = productHost(app)
  const docsHref = projectDocsHref(project)
  const [posts, release] = await Promise.all([
    getAllPosts(),
    project.isPrivate ? null : getRelease(project.slug),
  ])
  const writing = app.writing
    .map((slug) => posts.find((post) => post.slug === slug))
    .filter((post) => post !== undefined)
    .map((post) => ({
      slug: post.slug,
      title: post.title,
      description: post.description,
      href: postPath(post),
    }))
  // The record sits on the Dusk ground like a README landing, so it takes the
  // ground's tokens rather than the product's own accent.
  const cover = coverOf(project)

  return (
    <div className={styles.appLanding}>
      <section className={`${styles.hero} ${cover ? "warm-hero" : ""}`}>
        <div className={styles.heroGrid} />
        <MorphLink
          href="/projects#products"
          slug={project.slug}
          className={styles.back}
        >
          ← Projects
        </MorphLink>
        {cover ? (
          <IllustrationSlot ratio="16/9" slug={project.slug} src={cover} />
        ) : null}
        <div
          className={`${styles.heroContent} ${cover ? "warm-hero-copy" : ""}`}
        >
          <a className={styles.badge} href="https://beansontoast.app">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className={styles.badgeMark}
              src="/beansontoast-mark.svg"
              alt=""
              width={13}
              height={13}
            />
            A beansontoast product
          </a>
          <div className={styles.recordTitleRow}>
            {app.icon ? (
              <span
                className={styles.recordTitleIcon}
                style={{ viewTransitionName: `app-icon-${project.slug}` }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={app.icon} alt="" />
              </span>
            ) : null}
            <h1
              className={`${styles.title} ${styles.titleReadme}`}
              style={{ viewTransitionName: `project-${project.slug}` }}
            >
              {name}
            </h1>
          </div>
          {app.summary ? <p className={styles.tagline}>{app.summary}</p> : null}
          <div
            className={`${styles.actions} ${styles.actionsRecord} warm-hero-actions`}
          >
            {url ? (
              <a
                href={url}
                className={styles.lead}
                target="_blank"
                rel="noreferrer"
              >
                <ButtonIcon name="web" />
                Open {host} ↗
              </a>
            ) : null}
            {project.isPrivate ? null : (
              <a
                href={project.repoUrl}
                className={styles.secondary}
                target="_blank"
                rel="noreferrer"
              >
                <ButtonIcon name="github" />
                Source ↗
              </a>
            )}
            {docsHref ? <DocsButton href={docsHref} /> : null}
          </div>
          <RecordTimeline project={project} />
        </div>
      </section>

      <RecordSheet
        project={project}
        app={app}
        name={name}
        url={url}
        host={host}
        docsHref={docsHref}
        release={release}
        writing={writing}
        footer={docsHref ? <DocsCta href={docsHref} /> : null}
      />
    </div>
  )
}

// README-as-landing — the default. The project page is a nicer rendering of the
// repo README (the source of truth), under a compact site hero. A "Documentation"
// link appears only when the repo ships real docs beyond the README, so we never
// link to the docs from a page that would just show the same README again.
const ReadmeLanding = async ({
  project,
  icon,
  iconTiled = false,
  release,
}: {
  project: Project
  icon: string | null
  iconTiled?: boolean
  release: Release | null
}) => {
  const [facts, projects] = await Promise.all([
    getPackageFacts(project.slug),
    getProjects(),
  ])
  const linkTo = (other: Project) => ({
    slug: other.slug,
    name: other.name,
    type: typeFor(other.category),
  })
  // Other kud projects this package depends on, by their npm name. The family
  // has its own row of tiles at the foot of the page, so it is not repeated
  // in the infobox; a sibling it is built on still is, as that is a fact the
  // family row does not state.
  const builtOn = (facts?.dependencies ?? [])
    .filter((dep) => dep.startsWith("@kud/"))
    .map((dep) => projects.find((other) => other.slug === dep.slice(5)))
    .filter(
      (other): other is Project =>
        other !== undefined && other.slug !== project.slug,
    )
    .map(linkTo)
  const readme = getProjectReadme(project.readmeSlug ?? project.slug)
  const demoHref = project.slug in demos ? demoPath(project.slug) : null
  const cover = coverOf(project)
  const Body = readme?.data.body
  // Section headings (depth 2) drive a simple right-rail TOC.
  const toc = (readme?.data.toc ?? []).filter((item) => item.depth === 2)
  const isList = project.readmeLanding
  // Raycast extensions live in the raycast/extensions monorepo, so the hero links
  // to the Raycast Store + the monorepo source; Firefox add-ons link out to AMO
  // for the install. Either still offers docs when the project has them.
  const isRaycast = project.category === "raycast"
  const isWebext = project.category === "webext"
  const docsHref = projectDocsHref(project)
  // Every landing with sections gets its "On this page", pitch landings too.
  const showToc = toc.length > 1
  const age = release ? releaseAge(release.publishedAt) : null
  // The badge says what the project is; the licence moved to the timeline and
  // install or user counts to the infobox.
  const badgeLabel = isList ? "Curated list" : typeFor(project.category)

  return (
    <>
      <section className={`${styles.hero} ${cover ? "warm-hero" : ""}`}>
        <div className={styles.heroGrid} />
        <MorphLink href="/projects" slug={project.slug} className={styles.back}>
          ← Projects
        </MorphLink>
        {cover ? (
          <IllustrationSlot ratio="16/9" slug={project.slug} src={cover} />
        ) : null}
        <div
          className={`${styles.heroContent} ${cover ? "warm-hero-copy" : ""}`}
        >
          <div className={styles.badge}>
            <span className={styles.badgeDot} />
            {badgeLabel}
          </div>
          <div className={styles.recordTitleRow}>
            {icon ? (
              <span
                className={`${styles.recordTitleIcon} ${!iconTiled && icon.endsWith(".svg") ? styles.recordTitleGlyph : ""}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={icon} alt="" />
              </span>
            ) : null}
            <h1
              className={`${styles.title} ${styles.titleReadme}`}
              style={{ viewTransitionName: `project-${project.slug}` }}
            >
              {project.name}
            </h1>
          </div>
          {project.description ? (
            <p
              className={`${styles.tagline} ${release ? styles.taglineTight : ""}`}
            >
              {project.description}
            </p>
          ) : null}
          {release ? (
            <a
              href={release.url}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.releasePill}
              data-fresh={age?.fresh ? "" : undefined}
            >
              <span className={styles.releasePillDot} aria-hidden />
              <span className={styles.releasePillLabel}>
                {age?.fresh ? "New release" : "Latest"}
              </span>
              <span className={styles.releasePillVersion}>
                v{release.version}
              </span>
              {age ? (
                <span className={styles.releasePillAge}>{age.label}</span>
              ) : null}
              <span className={styles.releasePillArrow} aria-hidden>
                →
              </span>
            </a>
          ) : null}
          <div
            className={`${styles.actions} ${styles.actionsRecord} warm-hero-actions`}
          >
            {isRaycast ? (
              <>
                {project.installUrl ? (
                  // raycast:// protocol link — opens the extension in the Raycast
                  // app; no target=_blank so it doesn't leave a blank tab behind.
                  <a href={project.installUrl} className={styles.lead}>
                    <ButtonIcon name="raycast" />
                    Install Extension ↓
                  </a>
                ) : null}
                <a
                  href={project.storeUrl ?? project.homepage ?? project.repoUrl}
                  className={styles.secondary}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ButtonIcon name="raycast" />
                  Raycast Store ↗
                </a>
                <a
                  href={project.repoUrl}
                  className={styles.secondary}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ButtonIcon name="github" />
                  View source ↗
                </a>
                {docsHref ? <DocsButton href={docsHref} /> : null}
              </>
            ) : isWebext ? (
              <>
                {project.storeUrl ? (
                  <a
                    href={project.storeUrl}
                    className={styles.lead}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ButtonIcon name="firefox" />
                    Add to Firefox ↗
                  </a>
                ) : null}
                <a
                  href={project.repoUrl}
                  className={project.storeUrl ? styles.secondary : styles.lead}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ButtonIcon name="github" />
                  View source ↗
                </a>
                {docsHref ? <DocsButton href={docsHref} /> : null}
              </>
            ) : (
              <>
                {docsHref ? <DocsButton href={docsHref} lead /> : null}
                <a
                  href={project.repoUrl}
                  className={docsHref ? styles.secondary : styles.lead}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ButtonIcon name="github" />
                  {docsHref ? "GitHub ↗" : "View on GitHub ↗"}
                </a>
              </>
            )}
            {demoHref ? <DemoButton href={demoHref} /> : null}
          </div>
          <RecordTimeline project={project} />
        </div>
      </section>

      {Body ? (
        <div className={`${styles.readmeLayout} ${styles.readmeRecord}`}>
          <article className={styles.readme}>
            <DocsBody>
              <Body components={getMDXComponents()} />
            </DocsBody>
            {docsHref ? <DocsCta href={docsHref} /> : null}
          </article>
          <div className={styles.recordRail} data-infobox>
            <InfoboxFit />
            <ReadmeInfobox
              project={project}
              facts={facts}
              release={release}
              language={project.language}
              frameworks={facts ? frameworksOf(facts) : []}
              builtOn={builtOn}
            />
            {showToc ? <RailToc items={toc} /> : null}
          </div>
        </div>
      ) : null}
    </>
  )
}

// An app.json with a launch URL or any why/how/features content is worth the rich
// AppLanding hero. An app-like project with an empty (or missing) app.json — e.g. a
// desktop app still in its RFC/vote stage — falls back to its README instead of a
// sparse app shell, so it can be tagged kud-site-desktop from day one.
const appHasContent = (app: AppMeta): boolean =>
  Boolean(app.launchUrl || app.why || app.how || app.features.length > 0)

// The other members of a project's family, each as its own page presents it:
// an app or product by its app.json name, icon and summary, anything else by
// its repo. The shared core leads, then the rest by name.
const getFamily = async (
  project: Project,
): Promise<{ name: string; members: FamilyMember[] } | null> => {
  if (!project.ecosystem) return null
  const [projects, icons] = await Promise.all([getProjects(), getIcons()])
  const members = await Promise.all(
    projects
      .filter(
        (other) =>
          other.ecosystem === project.ecosystem && other.slug !== project.slug,
      )
      .sort(
        (a, b) =>
          Number(b.category === "lib") - Number(a.category === "lib") ||
          a.name.localeCompare(b.name),
      )
      .map(async (other): Promise<FamilyMember> => {
        const app = isAppCategory(other.category) ? getApp(other.slug) : null
        const product = app !== null && isProduct(app)
        const icon = app?.icon ?? icons[other.slug] ?? other.icon ?? null
        return {
          slug: other.slug,
          name: app ? appDisplayName(other.slug, app) : other.name,
          type: typeFor(other.category),
          summary:
            (product ? app.summary : null) ?? other.description ?? null,
          icon,
          tiled: await isTiledIcon(icon),
          morphIcon: Boolean(
            app?.icon && (product || appHasContent(app)) && icon === app.icon,
          ),
        }
      }),
  )
  return members.length > 0
    ? { name: ecosystemName(project.ecosystem), members }
    : null
}

const ProjectLanding = async ({
  params,
}: {
  params: Promise<{ slug: string }>
}) => {
  const { slug } = await params
  const project = await getProject(slug)
  if (!project) notFound()

  const authored = getLandingMdx(slug)
  const app = isAppCategory(project.category) ? getApp(slug) : null
  const showRecord = app !== null && isProduct(app)
  const showAppLanding = app !== null && !showRecord && appHasContent(app)
  // The record and the README landing both sit on the 1168px sheet, and the
  // footer takes that frame; the app and authored landings keep its default.
  const onSheet = showRecord || (!showAppLanding && !authored)
  const needsRelease = !showRecord && !showAppLanding && !authored
  // The AppLanding hero shows the app icon itself, so the README icon is hidden
  // there; an app-like project that falls back to the README still gets its icon.
  const [{ icon, iconTiled }, family, posts, release] = await Promise.all([
    showAppLanding || showRecord
      ? Promise.resolve({ icon: null as string | null, iconTiled: false })
      : getIcons().then(async (icons) => {
          const resolved = icons[slug] ?? project.icon ?? null
          return { icon: resolved, iconTiled: await isTiledIcon(resolved) }
        }),
    getFamily(project),
    postsAboutProject(slug),
    needsRelease ? getRelease(project.slug) : Promise.resolve(null),
  ])
  const cover = coverOf(project)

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
      {showRecord ? (
        <ProductRecord project={project} />
      ) : showAppLanding ? (
        <AppLanding project={project} />
      ) : authored ? (
        <MDXRemote
          source={authored}
          components={landingComponentsFor({
            icon,
            iconTiled,
            cover: cover ? { slug, src: cover } : null,
          })}
          options={{ parseFrontmatter: true }}
        />
      ) : (
        <ReadmeLanding
          project={project}
          icon={icon}
          iconTiled={iconTiled}
          release={release}
        />
      )}
      <ProjectPosts posts={posts} />
      {family ? (
        <ProjectFamily name={family.name} members={family.members} />
      ) : null}
      <SiteFooter className={onSheet ? styles.sheetFooter : undefined} />
    </main>
  )
}

export default ProjectLanding
