// What a render is made of, in one place: the render script reads it to render and
// to encode, and the hash that CI recomputes is taken over the part that makes pixels. A figure is rendered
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
  backdrop: "#e9ebed",
  // The seed of the page's random numbers (the ambient-occlusion noise): the same grain in every frame.
  seed: 20261205,
  // The stage the callouts are laid out on, in CSS pixels.
  stage: { width: 358, height: 478 },
}

// How the lossless frames become the clips. The frames are full-range RGB; both codecs get the same explicit
// conversion to limited-range BT.709 4:2:0 and say so in the stream, so no browser has to guess the matrix (a
// guess shifts the accent by about 5/255). One keyframe at the start is enough for a clip played once from its
// beginning. The CRF of each clip is not set here: it is searched, per figure, as the highest that still meets
// the quality floor (budgets.ts), and written into the manifest with the scores it reached.
export const ENCODE = {
  filter: "scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p",
  common: ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-r", "30", "-g", "300", "-an", "-map_metadata", "-1"],
  h264: ["-c:v", "libx264", "-preset", "veryslow", "-profile:v", "high", "-level", "3.1"],
  // Tried with and without at each figure; the smaller file at the floor is kept.
  h264Tune: ["-tune", "animation"],
  mp4: ["-movflags", "+faststart"],
  vp9: ["-c:v", "libvpx-vp9", "-b:v", "0", "-deadline", "good", "-cpu-used", "0", "-auto-alt-ref", "1", "-lag-in-frames", "25", "-tile-columns", "0", "-row-mt", "1"],
  // The CRF range searched, and its step.
  crf: { h264: [20, 40, 0.25], vp9: [24, 63, 1] },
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

// sha256 over what makes the pixels: those files, the three.js version, the sizes, the passes and the frame
// rate. It is the key of the lossless frames kept in .cache and the hash a manifest carries; how the frames are
// encoded is not in it (the manifest records that under `encode`), so an encoder setting never forces a render.
export const hashOf = (root: string, dossier: string, id: string) => {
  const hash = createHash("sha256")
  for (const file of filesOf(root, dossier, id)) hash.update(file).update("\0").update(readFileSync(join(root, file))).update("\0")
  const { fps, clip, stills, stage, seed } = SETTINGS
  hash.update(`three@${THREE_VERSION}\0`).update(JSON.stringify({ fps, clip, stills: { widths: stills.widths, passes: stills.passes }, stage, seed }))
  return hash.digest("hex")
}
