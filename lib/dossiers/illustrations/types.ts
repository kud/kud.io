// One mechanism illustration: a headline that states the claim, a row of frames
// (each its own <svg>, so a page can reflow them 4, 2 or 1 to a row), and a source
// line. Every frame of one figure shares its viewBox. The width is 260 units, the
// same for every sequence, so a part drawn once in parts.ts is the same size in
// every figure; only a "single" figure, one panorama, says how wide it is.
export type Frame = {
  // Short, in sentence case: the step's name. Shown in HTML, so it reflows.
  caption: string
  // One line under the frame; may be empty. Every figure in it traces to a source id.
  note: string
  // SVG markup without the <svg> element.
  body: string
}

export type Illustration = {
  // The figure's one-sentence claim.
  headline: string
  viewBox: { y0: number; h: number; w?: number }
  frames: Frame[]
  // Source ids, the words "not to scale", and any borrowed figure, starred. An
  // id in it must be a page in sources.yml: the build fails on one that is not.
  source: string
  // "sequence" (default): the frames are numbered steps in a grid. "single": one
  // panorama that spans the whole width at every breakpoint, with no step number.
  layout?: "sequence" | "single"
}
