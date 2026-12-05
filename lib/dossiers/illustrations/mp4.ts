// A reader of the few MP4 boxes that decide whether a clip plays the way the page needs it to: the order of the
// top-level boxes (moov before mdat, so the first bytes are enough to start), the tracks, and for the video
// track its codec record, its size, its length and its colour box. It reads; it never writes.
type Box = { type: string; start: number; end: number }

const boxes = (b: Buffer, from: number, to: number): Box[] => {
  const out: Box[] = []
  for (let i = from; i + 8 <= to; ) {
    let size = b.readUInt32BE(i), head = 8
    if (size === 1) { size = Number(b.readBigUInt64BE(i + 8)); head = 16 }
    if (size === 0) size = to - i
    if (size < head) break
    out.push({ type: b.toString("latin1", i + 4, i + 8), start: i + head, end: i + size })
    i += size
  }
  return out
}
const child = (b: Buffer, box: Box | undefined, ...path: string[]): Box | undefined =>
  path.reduce<Box | undefined>((at, type) => at && boxes(b, at.start, at.end).find((c) => c.type === type), box)

export type Mp4 = {
  // The top-level boxes, in file order.
  order: string[]
  tracks: number
  video: null | {
    format: string
    // profile_idc, the constraint byte and level_idc of the avcC record, as hex: what follows "avc1." in a type.
    avc: string | null
    width: number
    height: number
    seconds: number
    // The colr box: primaries / transfer / matrix, and whether it says full range.
    colour: null | { primaries: number; transfer: number; matrix: number; full: boolean }
  }
}

export const readMp4 = (b: Buffer): Mp4 => {
  const top = boxes(b, 0, b.length)
  const moov = top.find((box) => box.type === "moov")
  const traks = moov ? boxes(b, moov.start, moov.end).filter((box) => box.type === "trak") : []
  const trak = traks.find((t) => { const h = child(b, t, "mdia", "hdlr"); return h && b.toString("latin1", h.start + 8, h.start + 12) === "vide" })
  let video: Mp4["video"] = null
  if (trak) {
    const tkhd = child(b, trak, "tkhd")!, mdhd = child(b, trak, "mdia", "mdhd")!, stsd = child(b, trak, "mdia", "minf", "stbl", "stsd")!
    const wide = b[tkhd.start] === 1, at = tkhd.start + (wide ? 88 : 76)
    const long = b[mdhd.start] === 1
    const scale = b.readUInt32BE(mdhd.start + (long ? 20 : 12))
    const ticks = long ? Number(b.readBigUInt64BE(mdhd.start + 24)) : b.readUInt32BE(mdhd.start + 16)
    // stsd: version and flags, the entry count, then the first sample entry (a box whose 78 bytes of fields
    // come before its own children).
    const entry = boxes(b, stsd.start + 8, stsd.end)[0]
    const inner = boxes(b, entry.start + 78, entry.end)
    const avcC = inner.find((box) => box.type === "avcC"), colr = inner.find((box) => box.type === "colr")
    video = {
      format: entry.type,
      avc: avcC ? b.toString("hex", avcC.start + 1, avcC.start + 4) : null,
      width: b.readUInt32BE(at) / 65536,
      height: b.readUInt32BE(at + 4) / 65536,
      seconds: ticks / scale,
      colour: colr && b.toString("latin1", colr.start, colr.start + 4) === "nclx"
        ? { primaries: b.readUInt16BE(colr.start + 4), transfer: b.readUInt16BE(colr.start + 6), matrix: b.readUInt16BE(colr.start + 8), full: (b[colr.start + 10] & 0x80) !== 0 }
        : null,
    }
  }
  return { order: top.map((box) => box.type), tracks: traks.length, video }
}
