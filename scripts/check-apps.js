#!/usr/bin/env node
// Build-time check of every app record (content/projects/<slug>/app.json).
// A finished app needs what its launcher tile and page cannot do without: an
// icon, an accent, a one-line summary and at least one screenshot of the app
// itself, taken from fixture data. Art (lib/art.ts) stays optional.
//
// A record with `"draft": true` is not an app tile yet: it may hold just a
// display name (foxhop) and is skipped until it is filled in. (`listed` is
// another matter: it marks an app with no public repository, lib/listed-apps.ts.)
//
// Runs as `prebuild`, so a finished app with a missing field fails the build.
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const HEX = /^#[0-9a-f]{6}$/i

const isText = (value) => typeof value === "string" && value.trim() !== ""

// The problems with one record, as readable lines; empty when it is fine.
// `exists` tells whether a public path (e.g. "/apps/x.png") is on disk.
export const validateApp = (data, exists = () => true) => {
  if (data.draft === true) return []
  const problems = []
  if (!isText(data.icon)) problems.push("icon is missing")
  else if (!exists(data.icon))
    problems.push(`icon ${data.icon} is not in public/`)
  if (!isText(data.accent)) problems.push("accent is missing")
  else if (!HEX.test(data.accent))
    problems.push(`accent ${data.accent} is not a #rrggbb colour`)
  if (!isText(data.summary)) problems.push("summary is missing")
  const shots = Array.isArray(data.screenshots) ? data.screenshots : []
  if (!shots.some(isText)) problems.push("screenshots needs at least one entry")
  for (const shot of shots.filter(isText)) {
    if (!exists(shot)) problems.push(`screenshot ${shot} is not in public/`)
  }
  return problems
}

export const checkApps = (root) => {
  const projects = join(root, "content", "projects")
  const exists = (path) => existsSync(join(root, "public", path))
  const failures = []
  for (const slug of readdirSync(projects).sort()) {
    const file = join(projects, slug, "app.json")
    if (!existsSync(file)) continue
    const problems = validateApp(JSON.parse(readFileSync(file, "utf8")), exists)
    if (problems.length > 0) failures.push({ slug, problems })
  }
  return failures
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const failures = checkApps(process.cwd())
  for (const { slug, problems } of failures) {
    console.error(`content/projects/${slug}/app.json: ${problems.join("; ")}`)
  }
  if (failures.length > 0) {
    console.error(
      `${failures.length} app record(s) incomplete. Fill them in, or set "draft": true until they are.`,
    )
    process.exit(1)
  }
  console.log(
    "Every app record has its icon, accent, summary and a screenshot.",
  )
}
