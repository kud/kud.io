// Whether a figure's clip may start by itself once it is in view. It never does for a visitor who asked for
// reduced motion, nor when the browser reports Save-Data or a 2G-class connection: the figure then rests on its
// picture, nothing is fetched for the clip, and the Play button is the way in.
export type AutoplayHints = { reducedMotion: boolean; saveData?: boolean; effectiveType?: string }

export const shouldAutoplay = ({ reducedMotion, saveData, effectiveType }: AutoplayHints) =>
  !reducedMotion && !saveData && effectiveType !== "2g" && effectiveType !== "slow-2g"
