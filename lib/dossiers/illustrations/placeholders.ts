// What each illustration shows until it is drawn: its headline, its frames named
// and numbered, and every frame a hatched box saying that the drawing is to come.
// The box states no geometry and no figure, so nothing here can be taken for
// evidence. A drawn illustration replaces its entry in index.ts and keeps its id.
import { placeholder, W } from "./parts.ts"
import type { Illustration } from "./types.ts"

const SEQUENCE = { y0: 0, h: 200 }
const PANORAMA = { y0: 0, h: 220, w: 1040 }

const sequence = (headline: string, captions: string[]): Illustration => ({
  headline,
  viewBox: SEQUENCE,
  layout: "sequence",
  frames: captions.map((caption) => ({
    caption,
    note: "",
    body: placeholder(W, SEQUENCE.h, SEQUENCE.y0),
  })),
  source: "Drawing to come. Not to scale.",
})

const panorama = (headline: string, caption: string): Illustration => ({
  headline,
  viewBox: PANORAMA,
  layout: "single",
  frames: [{ caption, note: "", body: placeholder(PANORAMA.w, PANORAMA.h, PANORAMA.y0) }],
  source: "Drawing to come. Not to scale.",
})

export const PLACEHOLDERS: Record<string, Illustration> = {
  "waste-collection/kerb-diptych": panorama(
    "The kerb in two cities: a tied sack in Westminster, a two-wheel bin in Paris.",
    "Westminster and Paris at the kerb",
  ),
  "waste-collection/sack-to-hopper": sequence(
    "By hand: a sack goes from the pavement over the sill into the hopper.",
    ["Out at the kerb", "Lifted and thrown", "Swept and packed", "Nothing left behind"],
  ),
  "waste-collection/bin-lifter-rear": sequence(
    "A two-wheel bin is offered to the comb, tipped over the hopper and set back.",
    ["Pulled to the rear", "Offered to the chair", "Lifted and tipped", "Back to its spot"],
  ),
  "waste-collection/side-loader-arm": sequence(
    "The arm reaches out from the cab, grips the container and tips it into the top hopper.",
    ["Pull alongside", "Grip", "Lift and tip", "Set back"],
  ),
  "waste-collection/crane-underground": sequence(
    "A crane lifts the bin out of its pit, empties it from below and sets it back.",
    ["Hook the head", "Lift it out", "Empty from below", "Back into the pit"],
  ),
  "waste-collection/pneumatic": panorama(
    "Through a pipe: the waste travels underground to a terminal and never meets a bin.",
    "A pneumatic system, in section",
  ),
  "waste-collection/small-vehicles-water": panorama(
    "Small vehicles and water: a cargo bike and a boat in Amsterdam, a tricycle and a lutocar in São Paulo.",
    "Amsterdam by water, São Paulo by lane",
  ),
}
