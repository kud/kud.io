import type { ReactNode } from "react";
import { InkLink as Link } from "@/components/ink-link";
import { Terminal } from "./terminal";
import styles from "./landing-kit.module.css";

const isExternal = (href: string) => href.startsWith("http");

export const Hero = ({
  title,
  tagline,
  badge,
  children,
}: {
  title: ReactNode;
  tagline?: ReactNode;
  badge?: ReactNode;
  children?: ReactNode;
}) => (
  <section className={styles.hero}>
    <div className={styles.heroGrid} />
    <Link href="/projects" className={styles.back}>
      ← Projects
    </Link>
    <div className={styles.heroContent}>
      {badge ? (
        <div className={styles.badge}>
          <span className={styles.badgeDot} />
          {badge}
        </div>
      ) : null}
      <h1 className={styles.title}>{title}</h1>
      {tagline ? <p className={styles.tagline}>{tagline}</p> : null}
      {children ? <div className={styles.actions}>{children}</div> : null}
    </div>
  </section>
);

export const Action = ({
  href,
  primary,
  children,
}: {
  href: string;
  primary?: boolean;
  children: ReactNode;
}) => (
  <a
    href={href}
    className={primary ? styles.primary : styles.secondary}
    {...(isExternal(href) ? { target: "_blank", rel: "noreferrer" } : {})}
  >
    {children}
  </a>
);

export const Stats = ({ children }: { children: ReactNode }) => (
  <div className={styles.stats}>{children}</div>
);

export const Stat = ({
  value,
  label,
}: {
  value: ReactNode;
  label: ReactNode;
}) => (
  <div className={styles.stat}>
    <div className={styles.statValue}>{value}</div>
    <div className={styles.statLabel}>{label}</div>
  </div>
);

export const Section = ({
  eyebrow,
  title,
  sub,
  children,
}: {
  eyebrow?: ReactNode;
  title?: ReactNode;
  sub?: ReactNode;
  children: ReactNode;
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
);

// Code content comes in as a fenced code block (MDX children), not a prop, so
// next-mdx-remote renders it reliably. Install centres a single terminal;
// Terminal can be used directly for examples.
export const Install = ({
  children,
  label = "terminal",
  noCopy = false,
}: {
  children: ReactNode;
  label?: string;
  noCopy?: boolean;
}) => (
  <div className={styles.installWrap}>
    <Terminal label={label} noCopy={noCopy}>
      {children}
    </Terminal>
  </div>
);

// A terminal screenshot in the same window as Install: every shot sits at its
// native 1× scale in one frame width. `wide` is for a shot wider than that
// frame; on a narrow screen it keeps its native size and scrolls sideways
// rather than shrinking its text below reading size. The window chrome is
// decoration, so only the image speaks to assistive tech.
export const Shot = ({
  src,
  alt,
  title = "terminal",
  wide = false,
}: {
  src: string;
  alt: string;
  title?: string;
  wide?: boolean;
}) => (
  <div
    className={wide ? `${styles.shotWrap} ${styles.shotWide}` : styles.shotWrap}
  >
    <div className={styles.terminal}>
      <div className={styles.terminalBar} aria-hidden="true">
        <span className={styles.tdot} />
        <span className={styles.tdot} />
        <span className={styles.tdot} />
        <span className={styles.terminalLabel}>{title}</span>
      </div>
      <div className={styles.shotBody} tabIndex={wide ? 0 : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className={styles.shotImg} loading="lazy" />
      </div>
    </div>
  </div>
);

export const Features = ({ children }: { children: ReactNode }) => (
  <div className={styles.features}>{children}</div>
);

export const Feature = ({
  title,
  children,
}: {
  title: ReactNode;
  children?: ReactNode;
}) => (
  <div className={styles.feature}>
    <span className={styles.featureMark} />
    <h3>{title}</h3>
    {children ? <div className={styles.featureBody}>{children}</div> : null}
  </div>
);

export const CTA = ({
  href,
  title,
  sub,
  label = "Open documentation →",
}: {
  href: string;
  title?: ReactNode;
  sub?: ReactNode;
  label?: string;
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
);

// The component vocabulary available inside a project's landing.mdx.
export const landingComponents = {
  Hero,
  Action,
  Stats,
  Stat,
  Section,
  Install,
  Shot,
  Terminal,
  Features,
  Feature,
  CTA,
};
