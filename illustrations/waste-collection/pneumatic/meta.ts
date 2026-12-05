// The words and the labels of a figure: what the page prints around the render. Editing them does not
// change a pixel, so this file is not part of the render hash (render-config.ts); `npm run render:meta` refreshes
// the manifest. The words are drafts until the copy is final.
export const steps = [[0, 1.52], [1.52, 2.47], [2.47, 6.4], [6.4, 13.6]]
export const captions = [
  { n: 1, title: "Into the inlet", body: "The bag drops through a hatch 300 by 300 millimetres and rests on the closed valve." },
  { n: 2, title: "The valve opens", body: "The waste valve opens under the bag and the bag goes into the pipe." },
  { n: 3, title: "Along the pipe", body: "Along a 400 millimetre pipe under the street, at about 70 km/h according to the manufacturer." },
  { n: 4, title: "Cyclone, compactor, container", body: "A cyclone parts the waste from the air, a compactor packs it, and a swap truck takes the full container away. A mobile variant docks a vacuum truck at a tank." },
]
export const callouts = [
  [["inlet", 1, "Inlet hatch", "300 × 300 mm", 40, -30]],
  [["valve", 1, "Waste valve", "opens under the bag", 40, 30]],
  [["pipe", 1, "Buried pipe", "400 mm · Stockholm rule", 40, 40], ["band", 2, "Depth band", "generic 1–2.5 m*, schematic", -30, -40]],
  [["cyclone", 1, "Cyclone", "separates waste from air", -30, -34], ["truck", 2, "Swap truck", "takes the container", 40, 40]],
]
// The cyclone and the swap truck are both in the last frame, so the last callouts stay.
export const calloutUntil = [null, null, null, null]
export const meta = {
  title: "The pipe",
  place: "Stockholm",
  key: [{ label: "Moving: a bag", mark: "accent" }, { label: "Compacted: bags", mark: "accent-light" }, { label: "Schematic", mark: "schematic" }],
  timing: "Compressed; about 70 km/h in the pipe (manufacturer). *Generic range",
  sources: ["STO-06", "STO-18", "STO-05", "STO-19"],
}
