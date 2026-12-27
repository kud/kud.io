import type { Metadata } from "next"
import { InkLink as Link } from "@/components/ink-link"
import { hostOf } from "@/lib/links"
import {
  sectionsWithItems,
  type Edition,
  type LoadedEdition,
} from "@/lib/newsletter/content"
import {
  COPY,
  formatEditionDate,
  formatMonth,
  htmlLang,
  itemAnchor,
  newsletterHref,
  newsletterPath,
  ogLocale,
  otherLang,
  type Lang,
} from "@/lib/newsletter/language"
import { headline } from "@/lib/newsletter/prompt"
import { markdownHref } from "@/lib/newsletter/markdown"
import { spokenHeading } from "@/lib/newsletter/speech"
import { AskAi } from "@/components/newsletter/ask-ai"
import { Listen } from "@/components/newsletter/listen"
import { EditionBar } from "@/components/newsletter/edition-bar"
import { LangSwitch } from "@/components/newsletter/lang-switch"
import { Prose } from "@/components/newsletter/prose"
import { frenchTypography } from "@/lib/newsletter/french-typography"
import {
  ItemSelect,
  SelectionProvider,
  ShareItem,
} from "@/components/newsletter/research"
import {
  READER_SCRIPT,
  ReaderPreferences,
} from "@/components/newsletter/reader-preferences"
import { Signup } from "@/components/newsletter/signup"
import { isEmailAdvertised } from "@/lib/newsletter/notify/config"
import styles from "@/app/newsletter/newsletter.module.css"

export const EDITION_ROOT_ID = "newsletter-edition"

// The edition's text alone, for the device's own readers (Safari Reader and
// Listen to Page, Spoken Content, Android's Listen to this page) and for the
// page's Listen control: the bars, tools and footer sit outside it.
export const EDITION_ARTICLE_ID = "newsletter-edition-text"

const SITE = "https://kud.io"

// The signup only exists once the email side is advertised: the pipeline's
// public build flag, read in one place (notify/config) with the server check.
const emailConfigured = isEmailAdvertised

const capitalise = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1)

const writtenAt = (iso: string | null, lang: Lang) => {
  if (!iso) return null
  const time = new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", {
    timeZone: "Europe/London",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso))
  return lang === "fr"
    ? `Écrite à ${time}, heure de Londres`
    : `Written at ${time}, London time`
}

export const EditionView = ({
  edition,
  lang,
  dates,
}: {
  edition: LoadedEdition
  lang: Lang
  dates: string[]
}) => {
  const copy = COPY[lang]
  const displayText = (text: string) =>
    lang === "fr" ? frenchTypography(text) : text
  const page = { date: edition.date }
  const index = dates.indexOf(edition.date)
  const latest = index === 0
  const newer = index > 0 ? dates[index - 1] : null
  const older = index >= 0 && index < dates.length - 1 ? dates[index + 1] : null
  const sections = sectionsWithItems(edition)
  const minutes = edition.readingMinutes?.[lang]
  const words = edition.wordCount?.[lang]
  const at = writtenAt(edition.generatedAt, lang)
  const numberFormat = new Intl.NumberFormat(lang === "fr" ? "fr-FR" : "en-GB")

  return (
    <SelectionProvider
      edition={{
        date: edition.date,
        items: edition.items,
        narrative: edition.narrative,
      }}
      lang={lang}
      styles={styles}
    >
      <div className={styles.progress} aria-hidden="true" />
      <div
        id={EDITION_ROOT_ID}
        className={styles.edition}
        data-edition={edition.date}
        lang={htmlLang[lang]}
        suppressHydrationWarning
      >
        <script dangerouslySetInnerHTML={{ __html: READER_SCRIPT }} />
        <EditionBar
          date={edition.date}
          dates={dates}
          lang={lang}
          styles={styles}
        >
          <Listen
            lang={lang}
            articleId={EDITION_ARTICLE_ID}
            className={styles.tool}
          />
          <AskAi date={edition.date} lang={lang} styles={styles} />
          <ReaderPreferences
            lang={lang}
            rootId={EDITION_ROOT_ID}
            styles={styles}
          />
          <LangSwitch
            to={otherLang(lang)}
            page={page}
            label={copy.switchTo}
            short={copy.switchShort}
            className={styles.langSwitch}
          />
        </EditionBar>
        <p className={styles.researchHint}>{copy.researchHint}</p>

        <article
          id={EDITION_ARTICLE_ID}
          className={styles.editionText}
          lang={htmlLang[lang]}
          aria-labelledby={`${EDITION_ARTICLE_ID}-title`}
        >
          <header className={styles.masthead}>
            <p className={styles.kicker} data-listen="skip">
              {copy.name}
              {latest && (
                <span className={styles.kickerNote}> · {copy.latest}</span>
              )}
            </p>
            <h1
              id={`${EDITION_ARTICLE_ID}-title`}
              className={styles.title}
              data-listen-text={
                lang === "fr"
                  ? `Newsletter du ${formatEditionDate(edition.date, lang)}`
                  : `Newsletter, ${formatEditionDate(edition.date, lang)}`
              }
            >
              {capitalise(formatEditionDate(edition.date, lang))}
            </h1>
            {/* The pipeline's lede is the intro itself, which opens the body
              below; repeat it here only if an edition ever has its own. */}
            {edition.lede[lang] &&
              edition.lede[lang] !== edition.narrative.overview[lang] && (
                <p className={styles.lede}>
                  {displayText(edition.lede[lang])}
                </p>
              )}
            <p className={styles.meta} data-listen="skip">
              {minutes ? <strong>{minutes} min</strong> : null}
              {words ? (
                <span>
                  {numberFormat.format(words)}{" "}
                  {lang === "fr" ? "mots" : "words"}
                </span>
              ) : null}
              <span>{copy.items(edition.items.length)}</span>
              {at && <span>{at}</span>}
            </p>
            <nav
              data-listen="skip"
              className={styles.contents}
              aria-label={lang === "fr" ? "Sommaire" : "Contents"}
            >
              {sections.map((section) => (
                <a key={section.key} href={`#section-${section.key}`}>
                  {section.title[lang]}
                </a>
              ))}
            </nav>
          </header>

          {sections.map((section) => (
            <section
              key={section.key}
              id={`section-${section.key}`}
              className={styles.section}
              data-kind={section.kind}
              aria-labelledby={`section-${section.key}-title`}
            >
              <h2
                id={`section-${section.key}-title`}
                className={
                  section.key === "closing" || section.key === "overview"
                    ? styles.visuallyHidden
                    : styles.sectionTitle
                }
                data-listen={
                  section.key === "closing" || section.key === "overview"
                    ? "skip"
                    : undefined
                }
              >
                {section.title[lang]}
              </h2>

              {section.kind === "narrative" && (
                <Prose
                  lang={lang}
                  markdown={
                    edition.narrative[
                      section.key as "overview" | "analysis" | "closing"
                    ]?.[lang] ?? ""
                  }
                  citations
                  className={`${styles.prose} ${styles.narrative}`}
                  citationClassName={styles.citation}
                />
              )}

              {section.key === "timeline" && (
                <ol className={styles.timeline}>
                  {edition.timeline.map((entry) => (
                    <li key={`${entry.date}-${entry.text.en}`}>
                      <time dateTime={entry.date}>
                        {formatEditionDate(entry.date, lang, "short")}{" "}
                        {entry.date.slice(0, 4)}
                      </time>
                      <Prose lang={lang} markdown={entry.text[lang]} inline />
                    </li>
                  ))}
                </ol>
              )}

              {section.key === "inbrief" && (
                <ul className={styles.facts}>
                  {edition.inBrief.map((fact) => (
                    <li key={fact.text.en}>
                      <Prose lang={lang} markdown={fact.text[lang]} inline />
                    </li>
                  ))}
                </ul>
              )}

              {section.kind === "items" && (
                <div className={styles.items}>
                  {section.entries.map((item) => (
                    <section
                      key={item.id}
                      id={itemAnchor(item.id)}
                      data-item={item.id}
                      className={styles.item}
                      aria-labelledby={`${itemAnchor(item.id)}-title`}
                    >
                      <h3
                        id={`${itemAnchor(item.id)}-title`}
                        className={styles.itemTitle}
                        data-listen-text={spokenHeading(
                          {
                            id: item.id,
                            kicker: item.kicker?.[lang],
                            title: item.title[lang],
                          },
                          lang,
                        )}
                      >
                        <span className={styles.num}>{item.id}</span>
                        <span className={styles.visuallyHidden}> · </span>
                        {item.kicker?.[lang] && (
                          <span className={styles.kickerLabel}>
                            {displayText(item.kicker[lang])}
                            <span className={styles.visuallyHidden}> · </span>
                          </span>
                        )}
                        {item.kicker?.[lang] !== item.title[lang] && (
                          <span className={styles.itemTitleText}>
                            {displayText(item.title[lang])}
                          </span>
                        )}
                      </h3>
                      <div className={styles.itemTools} data-listen="skip">
                        <ShareItem
                          href={newsletterHref({ date: edition.date }, lang, {
                            hash: itemAnchor(item.id),
                          })}
                          lang={lang}
                          title={headline(item, lang)}
                          className={styles.share}
                          hiddenClassName={styles.visuallyHidden}
                        />
                        <ItemSelect
                          id={item.id}
                          title={headline(item, lang)}
                          lang={lang}
                          className={styles.select}
                          hiddenClassName={styles.visuallyHidden}
                        />
                      </div>
                      <Prose
                        lang={lang}
                        markdown={
                          edition.bodies[lang][item.id] || item.summary[lang]
                        }
                        blockLeads={section.key === "depth"}
                        className={styles.prose}
                      />
                      {item.sources.length > 0 && (
                        <div className={styles.sources} data-listen="skip">
                          <p className={styles.sourcesLabel}>{copy.sources}</p>
                          <ul>
                            {item.sources.map((source) => (
                              <li key={source.url}>
                                <a
                                  href={source.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={styles.sourceLink}
                                >
                                  <span className={styles.sourceName}>
                                    {source.label[lang]}
                                  </span>
                                  <span className={styles.sourceWhere}>
                                    <span className={styles.host}>
                                      {hostOf(source.url)}
                                    </span>
                                    <span
                                      className={styles.sourceArrow}
                                      aria-hidden="true"
                                    >
                                      ↗
                                    </span>
                                  </span>
                                </a>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </section>
                  ))}
                </div>
              )}
            </section>
          ))}
        </article>

        <footer className={styles.editionFooter}>
          <nav
            className={styles.pager}
            aria-label={lang === "fr" ? "Éditions" : "Editions"}
          >
            {older ? (
              <Link href={newsletterHref({ date: older }, lang)} rel="prev">
                ← {copy.previous}
                <small>{formatEditionDate(older, lang)}</small>
              </Link>
            ) : (
              <span />
            )}
            {newer && (
              <Link
                href={newsletterHref({ date: newer }, lang)}
                rel="next"
                className={styles.pagerNext}
              >
                {copy.next} →<small>{formatEditionDate(newer, lang)}</small>
              </Link>
            )}
          </nav>
          <p className={styles.footLinks}>
            <Link href={newsletterHref({ editions: true }, lang)}>
              {copy.archive}
            </Link>
            <a href={`/newsletter/${lang}.xml`}>{copy.feed}</a>
          </p>
          {emailConfigured() && <Signup lang={lang} styles={styles} />}
        </footer>
      </div>
    </SelectionProvider>
  )
}

// How many of the latest edition's subjects the index names before handing
// over to the edition itself: enough to show its range, few enough that the
// lede stays the summary.
const PREVIEW_ITEMS = 4

const summaryOf = (edition: Edition, lang: Lang) =>
  edition.lede[lang] ??
  edition.items
    .slice(0, 3)
    .map((item) => item.title[lang])
    .join(" · ")

// /newsletter/editions: the latest edition pinned at the top with its summary, then
// every earlier one by month. Each edition keeps its own address; this page
// only points at them.
export const EditionsView = ({
  editions,
  lang,
}: {
  editions: Edition[]
  lang: Lang
}) => {
  const copy = COPY[lang]
  const [latest, ...earlier] = editions
  const months = new Map<string, Edition[]>()
  for (const edition of earlier) {
    const month = edition.date.slice(0, 7)
    months.set(month, [...(months.get(month) ?? []), edition])
  }
  const href = (edition: Edition, hash?: string) =>
    newsletterHref({ date: edition.date }, lang, { hash })
  const minutes = latest?.readingMinutes?.[lang]
  const remaining = latest ? latest.items.length - PREVIEW_ITEMS : 0

  return (
    <div className={styles.index} lang={htmlLang[lang]}>
      <div className={styles.mastRow}>
        <p className={styles.kicker}>{copy.name}</p>
        <LangSwitch
          to={otherLang(lang)}
          page={{ editions: true }}
          label={copy.switchTo}
          short={copy.switchShort}
          className={styles.langSwitch}
        />
      </div>
      <h1 className={styles.indexTitle}>{copy.tagline}</h1>

      {latest ? (
        <section className={styles.featured} aria-labelledby="latest-edition">
          <h2 id="latest-edition" className={styles.sectionTitle}>
            {copy.latest}
          </h2>
          <h3 className={styles.featuredDate}>
            <Link href={href(latest)}>
              <time dateTime={latest.date}>
                {capitalise(formatEditionDate(latest.date, lang))}
              </time>
            </Link>
          </h3>
          <p className={styles.meta}>
            {minutes ? <strong>{minutes} min</strong> : null}
            <span>{copy.items(latest.items.length)}</span>
          </p>
          <p className={styles.featuredLede}>{summaryOf(latest, lang)}</p>
          <ol className={styles.featuredItems}>
            {latest.items.slice(0, PREVIEW_ITEMS).map((item) => (
              <li key={item.id}>
                <Link href={href(latest, itemAnchor(item.id))}>
                  <span className={styles.num}>{item.id}</span>
                  <span>{item.title[lang]}</span>
                </Link>
              </li>
            ))}
          </ol>
          <Link href={href(latest)} className={styles.featuredRead}>
            {copy.read}
            {remaining > 0 && (
              <span className={styles.featuredMore}>
                {" "}
                · {copy.more(remaining)}
              </span>
            )}{" "}
            →
          </Link>
        </section>
      ) : (
        <p className={styles.featuredLede}>
          <strong>{copy.emptyTitle}</strong> {copy.emptyBody}
        </p>
      )}

      {[...months].map(([month, list]) => (
        <section
          key={month}
          className={styles.month}
          aria-labelledby={`month-${month}`}
        >
          <h2 id={`month-${month}`} className={styles.sectionTitle}>
            {capitalise(formatMonth(month, lang))}
          </h2>
          <ol className={styles.archiveList}>
            {list.map((edition) => (
              <li key={edition.date}>
                <Link href={href(edition)}>
                  <time dateTime={edition.date}>
                    {capitalise(formatEditionDate(edition.date, lang))}
                  </time>
                  <span className={styles.archiveLede}>
                    {summaryOf(edition, lang)}
                  </span>
                  <span className={styles.archiveTitles}>
                    {copy.items(edition.items.length)}
                    {edition.readingMinutes?.[lang]
                      ? ` · ${edition.readingMinutes[lang]} min`
                      : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}

      <footer className={styles.indexFooter}>
        <p className={styles.footLinks}>
          <a href={`/newsletter/${lang}.xml`}>{copy.feed}</a>
        </p>
        {emailConfigured() && <Signup lang={lang} styles={styles} />}
      </footer>
    </div>
  )
}

const FEED_TITLE: Record<Lang, string> = {
  fr: "Newsletter (français) — kud.io",
  en: "Newsletter (English) — kud.io",
}

const feeds = (lang: Lang) => ({
  "application/rss+xml": [
    { url: `/newsletter/${lang}.xml`, title: FEED_TITLE[lang] },
  ],
})

export const newsletterMetadata = ({
  edition,
  lang,
  page,
}: {
  edition: Edition | null
  lang: Lang
  page: { date?: string; editions?: boolean }
}): Metadata => {
  const copy = COPY[lang]
  const title = edition
    ? `${copy.name} · ${capitalise(formatEditionDate(edition.date, lang))} — kud.io`
    : `${copy.name} — kud.io`
  const description = edition ? summaryOf(edition, lang) : copy.tagline
  const href = (to: Lang) => newsletterHref(page, to)
  // An edition shares its own card (app/newsletter/og), in the page's language;
  // listed under twitter too, since only an explicit list there displaces the
  // site-wide twitter-image every route inherits.
  const images = edition
    ? [
        {
          url: `/newsletter/og/${edition.date}/${lang}`,
          width: 1200,
          height: 630,
          alt: title,
        },
      ]
    : undefined
  // The bare address is the canonical, the sitemap entry (app/sitemap.ts) and
  // the x-default alike, so all three name one URL; the ?lang= variants stay
  // listed as its language alternates.
  return {
    title,
    description,
    alternates: {
      canonical: newsletterPath(page),
      languages: {
        fr: href("fr"),
        "en-GB": href("en"),
        "x-default": newsletterPath(page),
      },
      types: {
        ...feeds(lang),
        // The edition as Markdown, for language models (lib/newsletter/markdown.ts).
        ...(page.date
          ? {
              "text/markdown": [
                {
                  url: markdownHref(page.date, lang),
                  title: `${title} (Markdown)`,
                },
              ],
            }
          : {}),
      },
    },
    openGraph: {
      type: edition ? "article" : "website",
      url: `${SITE}${href(lang)}`,
      siteName: "kud.io",
      locale: ogLocale[lang],
      alternateLocale: ogLocale[otherLang(lang)],
      title,
      description,
      ...(edition?.publishedAt ? { publishedTime: edition.publishedAt } : {}),
      ...(images ? { images } : {}),
    },
    twitter: { title, description, ...(images ? { images } : {}) },
  }
}
