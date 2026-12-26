import type { MetadataRoute } from "next"

// AI crawlers walk every docs page and share card, rarely visited by people,
// and each miss costs the free plan's Fast Origin Transfer. They get only
// llms.txt, the page written for them.
const AI_CRAWLERS = [
  "GPTBot",
  "ClaudeBot",
  "Claude-Web",
  "anthropic-ai",
  "CCBot",
  "Bytespider",
  "PerplexityBot",
  "ExaSearchBot",
  "Google-Extended",
  "Applebot-Extended",
  "Amazonbot",
  "meta-externalagent",
  "FacebookBot",
  "cohere-ai",
  "Diffbot",
  "ImagesiftBot",
  "Omgilibot",
  "Timpibot",
  "YouBot",
  "AI2Bot",
]

// Link previews read the share cards under /og/; some of these honour
// robots.txt, so they keep the whole site.
const LINK_PREVIEWS = [
  "Twitterbot",
  "facebookexternalhit",
  "LinkedInBot",
  "Slackbot",
  "Slackbot-LinkExpanding",
  "Discordbot",
  "TelegramBot",
  "WhatsApp",
  "Bluesky Cardyb",
]

// The sitemap line is an absolute URL like every entry in it (app/sitemap.ts).
const robots = (): MetadataRoute.Robots => ({
  rules: [
    { userAgent: AI_CRAWLERS, allow: "/llms.txt", disallow: "/" },
    { userAgent: LINK_PREVIEWS, allow: "/" },
    // Share cards are images for link previews, not pages to index.
    { userAgent: "*", allow: "/", disallow: "/og/" },
  ],
  sitemap: "https://kud.io/sitemap.xml",
  host: "https://kud.io",
})

export default robots
