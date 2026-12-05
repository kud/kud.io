// The words and the labels of a figure: what the page prints around the render. Editing them does not
// change a pixel, so this file is not part of the render hash (render-config.ts); `npm run render:meta` refreshes
// the manifest. Tamsin owns the words; these are drafts.
export const steps = [[0, 4], [4, 8], [8, 12], [12, 16]]
export const captions = [
  { n: 1, title: "Bags leave the bike", body: "In Amsterdam a courier carries the bags from a cargo bike along the quay. Nothing is put out on the street." },
  { n: 2, title: "Handed to the boat", body: "At the quay edge the courier hands each bag to the crew of the waste barge moored on the Singel." },
  { n: 3, title: "Pushed along the lane", body: "In São Paulo's narrow lanes a lutocar of 240 litres is pushed to an electric tricycle." },
  { n: 4, title: "Tipped into the tricycle", body: "The lutocar is tipped into the tricycle, which takes 280 kilograms. None of these vehicles has published dimensions." },
]
export const callouts = [
  [["bike", 1, "Cargo bike", "schematic", 40, -36]],
  [["barge", 1, "Waste barge", "schematic", -30, 40], ["handover", 2, "Hand-over", "quay to deck", 40, -30]],
  [["lutocar", 1, "Lutocar", "240 L · schematic", 40, -30]],
  [["tricycle", 1, "Electric tricycle", "280 kg · schematic", -30, 40]],
]
export const meta = {
  fig: 7,
  title: "Small vehicles, and a boat",
  place: "Amsterdam · São Paulo",
  key: [{ label: "Moving: the bags, then the lutocar", mark: "accent" }, { label: "Schematic", mark: "schematic" }],
  timing: "Timing is schematic, not measured",
  sources: ["AMS-19", "SAO-25", "SAO-22"],
}
