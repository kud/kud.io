import { isValidElement, type ReactNode } from "react"
import { IllustrationSlot } from "@/components/illustration-slot"
import { InkLink as Link } from "@/components/ink-link"
import { labelOf, splitLines } from "@/lib/readout"
import { Terminal } from "./terminal"
import styles from "./landing-kit.module.css"

const isExternal = (href: string) => href.startsWith("http")

type HeroProps = {
  title: ReactNode
  tagline?: ReactNode
  badge?: ReactNode
  children?: ReactNode
  // The project's catalogue icon (lib/icons.ts), set by the route rather than
  // the MDX, so a landing shows the same icon as its card and family tile.
  icon?: string | null
  iconTiled?: boolean
  // Shows the project's drawing beside the copy, laid out as the README
  // landing's hero (app/warm.css .warm-hero). The route supplies the drawing.
  art?: boolean
  cover?: { slug: string; src: string } | null
}

export const Hero = ({
  title,
  tagline,
  badge,
  children,
  icon,
  iconTiled = false,
  art,
  cover,
}: HeroProps) => {
  const drawing = art ? cover : null
  return (
    <section className={`${styles.hero} ${drawing ? "warm-hero" : ""}`}>
      <div className={styles.heroGrid} />
      <Link href="/projects" className={styles.back}>
        ← Projects
      </Link>
      {drawing ? (
        <IllustrationSlot ratio="16/9" slug={drawing.slug} src={drawing.src} />
      ) : null}
      <div
        className={`${styles.heroContent} ${drawing ? `${styles.besideArt} warm-hero-copy` : ""}`}
      >
        {badge ? (
          <div className={styles.badge}>
            <span className={styles.badgeDot} />
            {badge}
          </div>
        ) : null}
        <div className={styles.titleRow}>
          {icon ? (
            <span
              className={`${styles.titleIcon} ${!iconTiled && icon.endsWith(".svg") ? styles.titleGlyph : ""}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={icon} alt="" />
            </span>
          ) : null}
          <h1 className={styles.title}>{title}</h1>
        </div>
        {tagline ? <p className={styles.tagline}>{tagline}</p> : null}
        {children ? (
          <div
            className={`${styles.actions} ${drawing ? "warm-hero-actions" : ""}`}
          >
            {children}
          </div>
        ) : null}
      </div>
    </section>
  )
}

export const Action = ({
  href,
  primary,
  children,
}: {
  href: string
  primary?: boolean
  children: ReactNode
}) => (
  <a
    href={href}
    className={primary ? styles.primary : styles.secondary}
    {...(isExternal(href) ? { target: "_blank", rel: "noreferrer" } : {})}
  >
    {children}
  </a>
)

export const Stats = ({ children }: { children: ReactNode }) => (
  <div className={styles.stats}>{children}</div>
)

export const Stat = ({
  value,
  label,
}: {
  value: ReactNode
  label: ReactNode
}) => (
  <div className={styles.stat}>
    <div className={styles.statValue}>{value}</div>
    <div className={styles.statLabel}>{label}</div>
  </div>
)

export const Section = ({
  eyebrow,
  title,
  sub,
  children,
}: {
  eyebrow?: ReactNode
  title?: ReactNode
  sub?: ReactNode
  children: ReactNode
}) => (
  <section className={styles.section}>
    {eyebrow || title || sub ? (
      <div className={styles.sectionHeader}>
        {eyebrow ? <span className={styles.eyebrow}>{eyebrow}</span> : null}
        {title ? <h2 className={styles.sectionTitle}>{title}</h2> : null}
        {sub ? <p className={styles.sectionSub}>{sub}</p> : null}
      </div>
    ) : null}
    {children}
  </section>
)

// Code content comes in as a fenced code block (MDX children), not a prop, so
// next-mdx-remote renders it reliably. Install centres a single terminal;
// Terminal can be used directly for examples.
export const Install = ({
  children,
  label = "terminal",
}: {
  children: ReactNode
  label?: string
}) => (
  <div className={styles.installWrap}>
    <Terminal label={label}>{children}</Terminal>
  </div>
)

const textOf = (node: ReactNode): string => {
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(textOf).join("")
  if (isValidElement<{ children?: ReactNode }>(node))
    return textOf(node.props.children)
  return ""
}

// Two terminals to compare: side by side when there is room, stacked on a phone.
export const Compare = ({
  children,
  note,
}: {
  children: ReactNode
  note?: ReactNode
}) => (
  <>
    <div className={styles.compare}>{children}</div>
    {note ? <p className={styles.compareNote}>{note}</p> : null}
  </>
)

// Program output, from a fenced block. Long lines wrap under their own column
// instead of scrolling, so it reads whole on a phone. `clipped` cuts it short
// and fades it out, for output whose length is the point; otherwise the first
// line and each row's label are set bold.
export const Readout = ({
  children,
  label,
  clipped,
}: {
  children: ReactNode
  label?: string
  clipped?: boolean
}) => (
  <div className={`${styles.readout} ${clipped ? styles.clipped : ""}`}>
    <Terminal label={label} copyable={false}>
      <pre>
        <code>
          {splitLines(textOf(children)).map(({ text, hang }, index) => {
            const bold = clipped ? "" : index === 0 ? text : labelOf(text)
            return (
              <span
                key={index}
                className={styles.line}
                style={{ paddingLeft: `${hang}ch`, textIndent: `-${hang}ch` }}
              >
                {bold ? <span className={styles.bold}>{bold}</span> : null}
                {text.slice(bold.length)}
                {"\n"}
              </span>
            )
          })}
        </code>
      </pre>
    </Terminal>
  </div>
)

export const Features = ({ children }: { children: ReactNode }) => (
  <div className={styles.features}>{children}</div>
)

export const Feature = ({
  title,
  children,
}: {
  title: ReactNode
  children?: ReactNode
}) => (
  <div className={styles.feature}>
    <span className={styles.featureMark} />
    <h3>{title}</h3>
    {children ? <div className={styles.featureBody}>{children}</div> : null}
  </div>
)

export const CTA = ({
  href,
  title,
  sub,
  label = "Open documentation →",
}: {
  href: string
  title?: ReactNode
  sub?: ReactNode
  label?: string
}) => (
  <section className={styles.ctaSection}>
    <div>
      {title ? <h2 className={styles.ctaTitle}>{title}</h2> : null}
      {sub ? <p className={styles.ctaSub}>{sub}</p> : null}
      <a
        href={href}
        className={styles.cta}
        {...(isExternal(href) ? { target: "_blank", rel: "noreferrer" } : {})}
      >
        {label}
      </a>
    </div>
  </section>
)

// The component vocabulary available inside a project's landing.mdx. The
// route binds the project's icon and drawing to the Hero, so no landing has to
// name them.
export const landingComponentsFor = ({
  icon,
  iconTiled,
  cover,
}: Pick<HeroProps, "icon" | "iconTiled" | "cover">) => ({
  Hero: (props: HeroProps) => (
    <Hero {...props} icon={icon} iconTiled={iconTiled} cover={cover} />
  ),
  Action,
  Stats,
  Stat,
  Section,
  Install,
  Terminal,
  Compare,
  Readout,
  Features,
  Feature,
  CTA,
})
