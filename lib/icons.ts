import { readdir, readFile } from "node:fs/promises"
import { join } from "node:path"
import { fetchImage } from "./remote-image.ts"

// slug → icon URL. Synced icons are raw URLs of each repo's assets/icon.{svg,png}
// (content/projects/icons.json). A project with no repo to carry one (a
// synthesised monorepo surface such as foxhop-cli) keeps it in this repo instead,
// as public/icons/<slug>.svg and/or .png; a local icon wins over a synced one.
let cache: Record<string, string> | null = null
let realCache: Record<string, string> | null = null

const LOCAL_DIR = "public/icons"
const LOCAL_ICON = /^(.+)\.(svg|png)$/i

const readSynced = async (): Promise<Record<string, string>> => {
  try {
    const raw = await readFile(
      join(process.cwd(), "content/projects/icons.json"),
      "utf8",
    )
    return JSON.parse(raw) as Record<string, string>
  } catch {
    return {}
  }
}

// SVG first, PNG as the fallback: the same ladder the sync applies to repos.
export const localIcons = (files: string[]): Record<string, string> => {
  const icons: Record<string, string> = {}
  for (const file of [...files].sort()) {
    const match = LOCAL_ICON.exec(file)
    if (!match) continue
    const [, slug, ext] = match
    if (icons[slug] && ext.toLowerCase() !== "svg") continue
    icons[slug] = `/icons/${file}`
  }
  return icons
}

// Shared family icons: projects in the same family reuse one local flat SVG
// (see design/project-icons.md) rather than storing duplicate copies.
export const SHARED_ICONS: Record<string, string> = {
  "amo-cli": "/icons/amo.svg",
  "androidtv-remote": "/icons/gtv.svg",
  "bsky-cli": "/icons/bsky.svg",
  "claude-dash-cli": "/icons/claude.svg",
  "claude-plugins": "/icons/claude.svg",
  "claude-sessions-cli": "/icons/claude.svg",
  "duux-cli": "/icons/duux.svg",
  "foxhop-cli": "/icons/foxhop.svg",
  "gandi-cli": "/icons/gandi.svg",
  "gandi-ink": "/icons/gandi.svg",
  "gtv-cli": "/icons/gtv.svg",
  "harness-fme-cli": "/icons/harness-fme.svg",
  "jenkins-cli": "/icons/jenkins.svg",
  "jenkins-ink": "/icons/jenkins.svg",
  "jira-cli": "/icons/jira.svg",
  "jira-ink": "/icons/jira.svg",
  "macos-media-keys-cli": "/icons/macos-media-keys.svg",
  "mcp-bsky": "/icons/bsky.svg",
  "mcp-gtv": "/icons/gtv.svg",
  "mcp-harness-fme": "/icons/harness-fme.svg",
  "mcp-jenkins": "/icons/jenkins.svg",
  "mcp-opencode": "/icons/opencode.svg",
  "mcp-pcloud": "/icons/pcloud.svg",
  "mcp-qobuz": "/icons/qobuz.svg",
  "mcp-sonarqube": "/icons/sonarqube.svg",
  "november-opencode": "/icons/november.svg",
  "november-vscode": "/icons/november.svg",
  "opencode-plugins": "/icons/opencode.svg",
  "opencode-sessions-cli": "/icons/opencode.svg",
  "pcloud-cli": "/icons/pcloud.svg",
  "pcloud-ink": "/icons/pcloud.svg",
  "qobuz-bridge": "/icons/qobuz.svg",
  "qobuz-cli": "/icons/qobuz.svg",
  "raycast-foxhop": "/icons/foxhop.svg",
  "raycast-gandi": "/icons/gandi.svg",
  "revu-cli": "/icons/revu.svg",
  "revu-vscode": "/icons/revu.svg",
  "sonarqube-cli": "/icons/sonarqube.svg",
  "webext-ui": "/icons/webext.svg",
}

const readLocal = async (): Promise<Record<string, string>> => {
  try {
    return localIcons(await readdir(join(process.cwd(), LOCAL_DIR)))
  } catch {
    return {}
  }
}

// Unified flat catalogue icons for /projects and the site launcher: local
// public/icons/*.svg marks win over synced repo logos.
export const getIcons = async (): Promise<Record<string, string>> => {
  if (cache) return cache
  const [synced, local] = await Promise.all([readSynced(), readLocal()])
  cache = { ...synced, ...SHARED_ICONS, ...local }
  return cache
}

// Real project logos for dedicated /projects/<slug> pages, docs and share
// cards: synced repo/store logos win, falling back to the flat catalogue SVG
// only when a project has no repo logo of its own.
export const getRealIcons = async (): Promise<Record<string, string>> => {
  if (realCache) return realCache
  const [synced, local] = await Promise.all([readSynced(), readLocal()])
  realCache = { ...SHARED_ICONS, ...local, ...synced }
  return realCache
}

// Whether an icon carries its own tile: a ground that fills the whole canvas,
// as the shared cream `<rect width="512" height="512">` of the repo icons does.
// A tiled icon bleeds to the edge of the plate it sits on, so the plate's
// rounded corners clip it into one shape; a bare glyph keeps the plate's
// padding and ground around it. Rasters are full app-icon art and count as
// tiled; a URL with no extension (a Raycast store icon) is unknown, so it
// keeps the plate. Unreadable or unreachable icons keep the plate: the safe look.
const SVG_NOISE =
  /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>|<(title|desc|defs|metadata|style)\b[\s\S]*?<\/\1>/gi

const attr = (tag: string, name: string): string | null =>
  new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, "i").exec(tag)?.[1] ?? null

const num = (value: string | null): number | null => {
  if (value === null) return null
  const n = Number.parseFloat(value)
  return Number.isFinite(n) ? n : null
}

export const svgHasTile = (svg: string): boolean => {
  const body = svg.replace(SVG_NOISE, "")
  const root = /<svg\b[^>]*>/i.exec(body)
  if (!root) return false
  const box = attr(root[0], "viewBox")?.trim().split(/[\s,]+/).map(Number)
  const width = box?.[2] ?? num(attr(root[0], "width"))
  const height = box?.[3] ?? num(attr(root[0], "height"))
  if (!width || !height) return false
  // The first drawn element, wherever it sits: a ground is drawn first.
  const first = /<(rect|path)\b[^>]*>/i.exec(
    body.slice(root.index + root[0].length),
  )
  if (!first) return false
  const [tag, kind] = first
  const fill = attr(tag, "fill")
  if (fill === "none" || fill === "transparent") return false
  const close = (value: number | null, target: number) =>
    value !== null && Math.abs(value - target) <= target * 0.01
  if (kind.toLowerCase() === "rect") {
    const full = (value: string | null, target: number) =>
      value === "100%" || close(num(value), target)
    return (
      (num(attr(tag, "x")) ?? 0) === 0 &&
      (num(attr(tag, "y")) ?? 0) === 0 &&
      full(attr(tag, "width"), width) &&
      full(attr(tag, "height"), height)
    )
  }
  // A path ground: the canvas traced as `M0 0H w V h H0 Z`.
  const d = attr(tag, "d")?.replace(/[\s,]+/g, " ").trim() ?? ""
  const trace = /^M ?0 0 ?H ?([\d.]+) ?V ?([\d.]+) ?H ?0 ?Z$/i.exec(d)
  return Boolean(
    trace && close(num(trace[1]), width) && close(num(trace[2]), height),
  )
}

const readIcon = async (src: string): Promise<string | null> => {
  if (src.startsWith("/")) {
    return readFile(join(process.cwd(), "public", src), "utf8").catch(() => null)
  }
  return (await fetchImage(src))?.bytes.toString("utf8") ?? null
}

const RASTER = /\.(?:png|jpe?g|webp|avif)(?:$|[?#])/i

export const isTiledIcon = async (
  src: string | null | undefined,
): Promise<boolean> => {
  if (!src) return false
  if (RASTER.test(src)) return true
  if (!/\.svg(?:$|[?#])/i.test(src)) return false
  const svg = await readIcon(src)
  return svg !== null && svgHasTile(svg)
}
