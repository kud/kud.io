import type { ReactNode } from "react"
import { InkLink as Link } from "@/components/ink-link"
import { BLOG_ROOT_ID, ThemeScopeScript } from "@/components/scoped-theme"
import { SiteFooter } from "@/components/site-footer"
import { ThemePicker } from "@/components/theme-picker"
import styles from "../blog/blog.module.css"

// The blog's shell, wholesale: the same wrapper id (so the same tokens and the
// same theme stamp), the same column, the same footer. Only the site line
// differs, naming the section.
const DossiersLayout = ({ children }: { children: ReactNode }) => (
  <div
    id={BLOG_ROOT_ID}
    data-theme="system"
    data-theme-scope
    suppressHydrationWarning
  >
    <ThemeScopeScript />
    <ThemePicker className="dusk-picker-top blog-picker" />
    <div className={styles.wrap}>
      <div className={styles.site}>
        <Link href="/" className={styles.who}>
          kud.io
        </Link>
        <Link href="/dossiers" className={styles.where}>
          /dossiers
        </Link>
      </div>
      {children}
    </div>
    <SiteFooter className={styles.footer} />
  </div>
)

export default DossiersLayout
