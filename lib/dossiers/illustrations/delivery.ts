// Whether a figure's committed files are what its manifest says and what the page may link: every file there,
// named by its own content, within its budget, nothing left over, and each MP4 built to start from its first
// bytes in the colours it was rendered in. It returns the problems as sentences; none means the figure is fit to
// serve. The build runs it on every figure a page draws (an illustration fence fails the build on any problem),
// and the delivery test runs it on every figure in the repository.
import { createHash } from "node:crypto"
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs"
import { join } from "node:path"
import { imageSize } from "image-size"
import { BUDGETS, clipBudget, codecOf } from "./budgets.ts"
import type { Manifest } from "./index.ts"
import { readMp4, type Mp4 } from "./mp4.ts"

// The files a manifest names: [file, kind, width].
export const filesOf = (manifest: Manifest): [string, "clip" | "image", number][] => [
  ...manifest.clip.variants.map((v): [string, "clip", number] => [v.file, "clip", manifest.clip.width]),
  ...Object.entries(manifest.posters).map(([w, file]): [string, "image", number] => [file, "image", Number(w)]),
  ...manifest.stills.flatMap((s) => Object.entries(s.files).map(([w, file]): [string, "image", number] => [file, "image", Number(w)])),
]

// What is wrong with one clip of a given size, against its budget.
export const clipProblems = (file: string, type: string, bytes: number, duration: number): string[] => {
  const codec = codecOf(type), budget = clipBudget(codec, duration)
  return bytes > budget ? [`${file} is ${bytes} B, over the ${codec} budget of ${budget} B for ${duration} s`] : []
}

// What is wrong with an MP4, read from its boxes, for a clip of the given size and length.
export const mp4Problems = (file: string, mp4: Mp4, want: { width: number; height: number; duration: number; fps: number; type: string }): string[] => {
  const out: string[] = []
  const moov = mp4.order.indexOf("moov"), mdat = mp4.order.indexOf("mdat")
  if (moov < 0 || mdat < 0 || moov > mdat) out.push(`${file}: moov must come before mdat (found ${mp4.order.join(", ")})`)
  if (mp4.tracks !== 1 || !mp4.video) out.push(`${file}: one video track and nothing else is expected (found ${mp4.tracks})`)
  const v = mp4.video
  if (!v) return out
  if (v.format !== "avc1") out.push(`${file}: the sample entry is ${v.format}, not avc1`)
  if (!want.type.includes(`avc1.${v.avc}`)) out.push(`${file}: its avcC record says avc1.${v.avc}, the manifest ${want.type}`)
  if (v.width !== want.width || v.height !== want.height) out.push(`${file}: tkhd is ${v.width} x ${v.height}, not ${want.width} x ${want.height}`)
  const frames = Math.ceil(want.duration * want.fps)
  if (Math.abs(v.seconds - frames / want.fps) > 1 / want.fps + 1e-6) out.push(`${file}: lasts ${v.seconds.toFixed(3)} s, not ${(frames / want.fps).toFixed(3)} s to within a frame`)
  if (!v.colour || v.colour.primaries !== 1 || v.colour.transfer !== 1 || v.colour.matrix !== 1 || v.colour.full) out.push(`${file}: the colr box must say BT.709 (1/1/1), limited range (found ${JSON.stringify(v.colour)})`)
  return out
}

export const figureProblems = (dir: string, manifest: Manifest): string[] => {
  const out: string[] = []
  const named = filesOf(manifest)
  for (const [file, kind, width] of named) {
    const path = join(dir, file)
    if (!existsSync(path)) { out.push(`${file} is missing`); continue }
    const bytes = readFileSync(path)
    const stamp = /-([0-9a-f]{8})\.[a-z0-9]+$/.exec(file)?.[1]
    if (stamp !== createHash("sha256").update(bytes).digest("hex").slice(0, 8)) out.push(`${file} is not named by its content (sha256 prefix)`)
    if (kind === "image") {
      if (bytes.length > BUDGETS.image[width]) out.push(`${file} is ${bytes.length} B, over the ${BUDGETS.image[width]} B budget of a ${width} px image`)
      const size = imageSize(bytes), height = Math.round((width * manifest.clip.height) / manifest.clip.width)
      if (size.width !== width || size.height !== height) out.push(`${file} is ${size.width} x ${size.height}, not ${width} x ${height}`)
    }
  }
  for (const v of manifest.clip.variants) {
    const path = join(dir, v.file)
    if (!existsSync(path)) continue
    const bytes = statSync(path).size
    if (bytes !== v.bytes) out.push(`${v.file} is ${bytes} B, the manifest says ${v.bytes}`)
    out.push(...clipProblems(v.file, v.type, bytes, manifest.duration))
    if (codecOf(v.type) === "h264") out.push(...mp4Problems(v.file, readMp4(readFileSync(path)), { width: manifest.clip.width, height: manifest.clip.height, duration: manifest.duration, fps: manifest.fps, type: v.type }))
  }
  // An H.264 MP4 is the floor every browser plays: it is always there, and last, after any smaller variant.
  const last = manifest.clip.variants.at(-1)
  if (!last || codecOf(last.type) !== "h264" || !last.file.endsWith(".mp4")) out.push(`the last clip variant must be the H.264 MP4`)
  const known = new Set([...named.map(([file]) => file), "manifest.json"])
  for (const file of existsSync(dir) ? readdirSync(dir) : []) if (!known.has(file)) out.push(`${file} is in the figure's directory and in no manifest`)
  return out
}

// The bytes of every clip a page plays, for a browser that plays H.264 only, and for one that takes the first
// source it can play (VP9 where a figure offers it).
export const pageClipBytes = (manifests: Manifest[]) => ({
  h264: manifests.reduce((sum, m) => sum + (m.clip.variants.find((v) => codecOf(v.type) === "h264")?.bytes ?? 0), 0),
  vp9: manifests.reduce((sum, m) => sum + (m.clip.variants[0]?.bytes ?? 0), 0),
})
