import { spawnSync } from "node:child_process"

// The type string of a clip's <source>, read from the file itself (ffprobe), never typed: avc1.PPCCLL from the
// stream's profile and level (the delivery test holds it against the avcC record in the file), vp09.PP.LL.DD from the stream's profile, its level (or, where the container
// holds none, the lowest level of the VP9 table that fits its size and rate) and its bit depth.
// profile_idc and the constraint byte libx264 writes for it
const H264_PROFILES: Record<string, string> = { High: "6400", Main: "4d40", "Constrained Baseline": "42c0" }
const VP9_LEVELS = [[10, 829440, 36864], [11, 2764800, 73728], [20, 4608000, 122880], [21, 9216000, 245760], [30, 20736000, 552960], [31, 36864000, 983040], [40, 83558400, 2228224], [41, 160432128, 2228224], [50, 311951360, 8912896], [51, 588251136, 8912896]]
export const sourceType = (file: string) => {
  const r = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=codec_name,profile,level,pix_fmt,width,height,r_frame_rate", "-of", "json", file], { encoding: "utf8" })
  if (r.status !== 0) throw new Error(`ffprobe failed on ${file}: ${r.stderr}`)
  const v = JSON.parse(r.stdout).streams[0]
  if (v.codec_name === "h264") {
    const profile = H264_PROFILES[v.profile as string]
    if (!profile) throw new Error(`${file}: unexpected H.264 profile ${v.profile}`)
    return `video/mp4; codecs="avc1.${profile}${Number(v.level).toString(16).padStart(2, "0")}"`
  }
  if (v.codec_name === "vp9") {
    const [num, den] = v.r_frame_rate.split("/").map(Number), size = v.width * v.height
    const level = v.level > 0 ? v.level : VP9_LEVELS.find(([, rate, picture]) => size * (num / den) <= rate && size <= picture)![0]
    const two = (n: number) => String(n).padStart(2, "0")
    return `video/webm; codecs="vp09.${two(Number(/\d+/.exec(v.profile)![0]))}.${two(level)}.${/p10/.test(v.pix_fmt) ? "10" : /p12/.test(v.pix_fmt) ? "12" : "08"}"`
  }
  throw new Error(`${file}: unexpected codec ${v.codec_name}`)
}
