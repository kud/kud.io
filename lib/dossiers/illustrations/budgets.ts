// What a figure may cost a reader, in one place. The render script refuses to write a clip that breaks one, the
// build refuses a page that links one, and the delivery test checks every committed file against them.
export const KB = 1000

export const BUDGETS = {
  // A clip, by codec: so many bytes a second of its duration, and never more than the cap.
  clip: {
    h264: { perSecond: 30 * KB, max: 500 * KB },
    vp9: { perSecond: 22 * KB, max: 380 * KB },
  },
  // A VP9 variant is shipped beside the H.264 only where it is at least this much smaller at the same floor.
  vp9Saving: 0.2,
  // A still or a poster, by width. Provisional: to be set to the measured sizes plus 10 % after a full render.
  image: { 716: 45 * KB, 1432: 130 * KB } as Record<string, number>,
  // Every clip of one page, for a browser that plays H.264 only, and for one that takes VP9 where it is offered.
  page: { h264: 2500 * KB, vp9: 1800 * KB },
  // The figures' script, minified and gzipped.
  script: 1500,
  // The quality floor, SSIM against the lossless frames in the clip's own colour space: the mean over the clip
  // and its worst frame. These are the scores of the crane proof the designer approved; no clip ships below.
  floor: { mean: 0.99155, min: 0.98457 },
}

export type Codec = keyof typeof BUDGETS.clip

export const clipBudget = (codec: Codec, duration: number) => Math.min(BUDGETS.clip[codec].perSecond * duration, BUDGETS.clip[codec].max)

export const codecOf = (type: string): Codec => (/vp0?9/.test(type) ? "vp9" : "h264")
