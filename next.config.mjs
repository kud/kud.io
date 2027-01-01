import { existsSync, readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { createMDX } from "fumadocs-mdx/next"
import { demoRewrites, readDemos } from "./lib/demos.mjs"

// Written by scripts/sync-notion.js from posts marked Retired in Notion.
const readBlogRedirects = () => {
  try {
    return JSON.parse(readFileSync("content/blog-redirects.json", "utf8"))
  } catch {
    return []
  }
}

// The newest newsletter edition with an edition.json, read the way
// lib/newsletter/content.ts reads it (NEWSLETTER_CONTENT_DIR for fixtures).
// Plain JavaScript because this file cannot import the TypeScript loader.
const newsletterRedirects = () => {
  const dir = process.env.NEWSLETTER_CONTENT_DIR
    ? path.resolve(process.env.NEWSLETTER_CONTENT_DIR)
    : path.join("content", "newsletter")
  let latest
  try {
    latest = readdirSync(dir)
      .filter(
        (name) =>
          /^\d{4}-\d{2}-\d{2}$/.test(name) &&
          existsSync(path.join(dir, name, "edition.json")),
      )
      .sort()
      .at(-1)
  } catch {
    return []
  }
  return latest
    ? [
        {
          source: "/newsletter",
          destination: `/newsletter/${latest.replaceAll("-", "/")}`,
          permanent: false,
        },
      ]
    : []
}

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  // React-PDF bundles its own reconciler + Yoga layout engine; keep it as a
  // runtime Node dependency rather than letting the bundler inline it.
  serverExternalPackages: ["@react-pdf/renderer"],

  // The share cards regenerate with their pages (hourly, the GitHub fetch's
  // revalidate), so the function that redraws one needs the card font and the
  // icons and art it reads from disk; public/ is not in a function by default.
  outputFileTracingIncludes: {
    "/projects/**/*-image": [
      "./lib/og/fonts/**",
      "./public/apps/**",
      "./public/projects/art/**",
    ],
  },

  // Post URLs nest by date, so a reader can truncate to /blog/2020/06/ or
  // /blog/2020/. Those are meant to become archive pages; until they do a
  // redirect is the honest placeholder, because the alternative is a URL
  // shape that invites a 404. Replace these with real routes, do not keep
  // both — a redirect shadowing a page is a silent way to lose it.
  redirects: async () => [
    { source: "/blog/:year(\\d{4})", destination: "/blog", permanent: false },
    {
      source: "/blog/:year(\\d{4})/:month(\\d{2})",
      destination: "/blog",
      permanent: false,
    },
    // A retired post folded into a later one lands on that post. Listed before
    // the generated file, which sends every retired post to the index: the
    // first matching redirect wins.
    {
      source: "/blog/2017/12/01/macos-ssh-passphrase-fix",
      destination: "/blog/2020/06/08/ssh-config-include",
      permanent: true,
    },
    // The newsletter opens on its newest edition, at that edition's own dated
    // address. Temporary, because the target moves with every edition; built
    // here from the content on disk because the site rebuilds on each publish,
    // so the build that ships an edition is the build that points at it.
    // Redirects run before the proxy and keep the query, so ?lang=en survives
    // the hop and the proxy then serves the English twin. With no edition yet
    // there is no redirect and /newsletter renders the (empty) list instead.
    ...newsletterRedirects(),
    // The old archive is the list of every edition.
    {
      source: "/newsletter/archive",
      destination: "/newsletter/editions",
      permanent: false,
    },
    // Referrals left the catalogue for a footer link; its old landing goes
    // straight to the site.
    {
      source: "/projects/referrals",
      destination: "https://referrals.kud.io",
      permanent: true,
    },
    // mcp-trakt is archived: its landing and docs go to the repo, which stays
    // readable, and its plugin page to the plugins' docs.
    {
      source: "/projects/mcp-trakt/:path*",
      destination: "https://github.com/kud/mcp-trakt",
      permanent: true,
    },
    // models-dev-cli and sim-crafter-cli are archived too.
    {
      source: "/projects/models-dev-cli/:path*",
      destination: "https://github.com/kud/models-dev-cli",
      permanent: true,
    },
    {
      source: "/projects/sim-crafter-cli/:path*",
      destination: "https://github.com/kud/sim-crafter-cli",
      permanent: true,
    },
    {
      source: "/projects/claude-plugins/docs/trakt",
      destination: "/projects/claude-plugins/docs",
      permanent: true,
    },
    // mcp-getstream-feeds is archived, and its plugin removed.
    {
      source: "/projects/mcp-getstream-feeds/:path*",
      destination: "https://github.com/kud/mcp-getstream-feeds",
      permanent: true,
    },
    {
      source: "/projects/claude-plugins/docs/getstream-feeds",
      destination: "/projects/claude-plugins/docs",
      permanent: true,
    },
    ...readBlogRedirects().map((redirect) => ({
      ...redirect,
      permanent: true,
    })),
  ],

  // Hosted demos (content/projects/demos.json) live in their own Vercel
  // projects and are served under /projects/<slug>/demo. See lib/demos.mjs.
  //
  // The last two keep the old address of every picture that became a WebP, for
  // pages elsewhere that link it. A rewrite listed this way is only tried once
  // no file answers, so a PNG that is still in public/ is served as it is.
  rewrites: async () => [
    ...demoRewrites(readDemos()),
    {
      source: "/blog/:slug/:hash([0-9a-f]{12}).png",
      destination: "/blog/:slug/:hash.webp",
    },
    {
      source: "/apps/:app([a-z0-9-]+)-shot.png",
      destination: "/apps/:app-shot.webp",
    },
  ],
}

const withMDX = createMDX()

export default withMDX(config)
