// What a render is made of, in one place: the render script reads it to render and
// to encode, and the hash that CI recomputes is taken over it. A figure is rendered
// on a developer's machine and its clips and stills are committed; nothing renders on
// Vercel or in Actions. CI only checks that the committed output still matches the
// scene it came from (lib/dossiers/illustrations/manifests.test.ts).
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { join, posix } from "node:path"

export const THREE_VERSION = "0.170.0"

export const SETTINGS = {
  fps: 30,
  // The 358 x 478 CSS stage at x2: the clip is 716 x 956, rendered natively.
  clip: { width: 716, height: 956, passes: 8, shutter: 1 / 45 },
  // Stills are rendered natively at each size (x2 and x4 of the stage), never upscaled.
  stills: { widths: [716, 1432], passes: 10, webpQuality: 82 },
  mp4: ["-c:v", "libx264", "-preset", "slow", "-tune", "animation", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an"],
  mp4Crf: { start: 28, max: 40 },
  webm: ["-c:v", "libvpx-vp9", "-crf", "40", "-b:v", "0", "-row-mt", "1", "-pix_fmt", "yuv420p", "-an"],
  // Each clip stays under 500 KB: if the MP4 is over, the CRF is raised one step at a time.
  budgetBytes: 500_000,
  backdrop: "#e9ebed",
  // The stage the callouts are laid out on, in CSS pixels.
  stage: { width: 358, height: 478 },
}

// The plate as it comes out of the render: the studio's backdrop after tone mapping measures (226, 227, 230)
// in every still and clip. The stage behind the picture and the manifest carry this value, so nothing shows
// at the edges while a clip loads.
export const PLATE = "#e2e3e6"

export const sceneFile = (dossier: string, id: string) => `illustrations/${dossier}/${id}/scene.ts`
export const metaFile = (dossier: string, id: string) => `illustrations/${dossier}/${id}/meta.ts`
export const outputDir = (dossier: string, id: string) => `public/dossiers/${dossier}/illustrations/${id}`

// The repo files a scene is drawn with: the scene itself and, transitively, every .ts file it
// imports (the studio, the chassis, the shared vehicles and motion helpers). The studio and the
// chassis are always in, as the spec has it; a helper a scene does not import is not.
const IMPORT = /from\s+["']([^"']+\.ts)["']/g
export const filesOf = (root: string, dossier: string, id: string) => {
  const seen = new Set<string>()
  const visit = (file: string) => {
    if (seen.has(file)) return
    seen.add(file)
    let text = ""
    try {
      text = readFileSync(join(root, file), "utf8")
    } catch {
      return
    }
    // meta.ts holds the words and the labels, which change no pixel: it is not part of the hash.
    for (const match of text.matchAll(IMPORT)) if (!match[1].endsWith("/meta.ts") && match[1] !== "./meta.ts") visit(posix.normalize(posix.join(posix.dirname(file), match[1])))
  }
  visit(sceneFile(dossier, id))
  for (const file of ["lib/dossiers/illustrations/studio.ts", "lib/dossiers/illustrations/city-chassis.ts"]) visit(file)
  return [...seen].sort()
}

// sha256 over those files, the three.js version and the render settings (passes, fps, sizes,
// encoder arguments).
export const hashOf = (root: string, dossier: string, id: string) => {
  const hash = createHash("sha256")
  for (const file of filesOf(root, dossier, id)) {
    hash.update(file).update("\0")
    try {
      hash.update(readFileSync(join(root, file)))
    } catch {
      hash.update("missing")
    }
    hash.update("\0")
  }
  hash.update(`three@${THREE_VERSION}\0`).update(JSON.stringify(SETTINGS))
  return hash.digest("hex")
}

// The same, over what makes the pixels only (the scene's files, three.js, sizes, passes and frame rate): the
// key of the lossless frames kept in .cache, which an encoder setting must not throw away.
export const pixelHashOf = (root: string, dossier: string, id: string) => {
  const hash = createHash("sha256")
  for (const file of filesOf(root, dossier, id)) hash.update(file).update("\0").update(readFileSync(join(root, file))).update("\0")
  const { fps, clip, stills, stage } = SETTINGS
  hash.update(`three@${THREE_VERSION}\0`).update(JSON.stringify({ fps, clip, stills: { widths: stills.widths, passes: stills.passes }, stage }))
  return hash.digest("hex")
}
