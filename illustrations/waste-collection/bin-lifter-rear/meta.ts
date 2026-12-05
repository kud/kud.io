// The words and the labels of a figure: what the page prints around the render. Editing them does not
// change a pixel, so this file is not part of the render hash (render-config.ts); `npm run render:meta` refreshes
// the manifest. The words are drafts until the copy is final.
export const steps = [[0, 2.3], [2.3, 3.35], [3.35, 8.95], [8.95, 12.45]]
export const captions = [
  { n: 1, title: "Pulled to the rear", body: "The loader wheels a two-wheel bin from the pavement to the lifter at the tailgate." },
  { n: 2, title: "Offered to the comb", body: "The lip of the bin locks on the comb. Two-wheel bins up to 400 litres take a comb (EN 840-1)." },
  { n: 3, title: "Lifted and tipped", body: "The lifter raises the bin and tips it over the hopper; the lid falls open by gravity. About 6 to 7 seconds in reality." },
  { n: 4, title: "Back to its spot", body: "The loader wheels the bin back to where it stood. In Paris it has to be taken in within 15 minutes of the round." },
]
export const callouts = [
  [["bin", 1, "Two-wheel bin", "up to 400 L", 40, -40]],
  [["comb", 1, "Comb", "schematic", -30, -36], ["lip", 2, "Bin lip", "locks on the comb", 40, 110]],
  [["lifter", 1, "Lifter", "electric <57 or <61 dB(A) · manufacturer, conflicting", -30, 150]],
  [["bin", 1, "Bin back on its spot", "Paris: in within 15 min", 40, -36]],
]
export const meta = {
  title: "The bin on the lifter",
  place: "Paris · London",
  key: [{ label: "Moving: the bin", mark: "accent" }, { label: "Schematic", mark: "schematic" }],
  timing: "Cycle 6–7 s in reality, manufacturer figure",
  sources: ["LON-18", "STD-04", "STD-05", "PAR-03"],
}
