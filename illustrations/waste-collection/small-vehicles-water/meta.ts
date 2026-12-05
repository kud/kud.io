// The words and the labels of a figure: what the page prints around the render. Editing them does not
// change a pixel, so this file is not part of the render hash (render-config.ts); `npm run render:meta` refreshes
// the manifest. The words are drafts until the copy is final.
// The second step ends on the cut between the two cities (scene.ts, CUT).
export const steps = [[0, 2.45], [2.45, 8.65], [8.65, 11.55], [11.55, 16.7]]
export const captions = [
  { n: 1, title: "Bags leave the bike", body: "In Amsterdam a courier carries the bags from a cargo bike along the quay. Nothing is put out on the street." },
  { n: 2, title: "Handed to the boat", body: "At the quay edge the courier hands each bag to the crew of the waste barge moored on the Singel." },
  { n: 3, title: "Pushed along the lane", body: "In São Paulo's narrow lanes a lutocar of 240 litres is pushed to an electric tricycle." },
  { n: 4, title: "Tipped into the tricycle", body: "The lutocar is tipped into the tricycle, which takes 280 kilograms. None of these vehicles has published dimensions." },
]
export const callouts = [
  [["bike", 1, "Cargo bike", "schematic", 40, 100]],
  [["barge", 1, "Waste barge", "schematic", -30, 40], ["handover", 2, "Hand-over", "courier to the boat's crew", -30, 180]],
  [["lutocar", 1, "Lutocar", "240 L · schematic", -30, 65]],
  [["tricycle", 1, "Electric tricycle", "280 kg · schematic", 40, 85]],
]
export const meta = {
  title: "Small vehicles, and a boat",
  place: "Amsterdam · São Paulo",
  key: [{ label: "Moving: the bags, then the lutocar", mark: "accent" }],
  timing: "Vehicles and timing are schematic, not measured",
  sources: ["AMS-19", "SAO-25", "SAO-22"],
}
