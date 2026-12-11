// The words and the labels of a figure: what the page prints around the render. Editing them does not
// change a pixel, so this file is not part of the render hash (render-config.ts); `npm run render:meta` refreshes
// the manifest. The words are drafts until the copy is final.
export const steps = [[0, 1.15], [1.15, 4.7], [4.7, 6.6], [6.6, 10]]
export const captions = [
  { n: 1, title: "Out at the kerb", body: "The lorry reverses to a tied sack left on the pavement." },
  { n: 2, title: "Lifted and thrown", body: "The loader lifts the sack and throws it over the sill into the hopper mouth." },
  { n: 3, title: "Swept and packed", body: "The packer plate sweeps the hopper into the body. Its stroke is not published, so it is drawn as a schematic." },
  { n: 4, title: "Nothing left behind", body: "The lorry eases up to the next stop and the loader walks after it. Where the sack stood, the pavement is empty. In Taipei the bag is handed over at a fixed stop." },
]
export const callouts = [
  [["sack", 1, "Tied sack", "on the pavement", 40, -30]],
  [["mouth", 1, "Hopper mouth", "over a low sill", -30, -40]],
  [["plate", 1, "Packer plate", "schematic", -30, -40], ["hopper", 2, "Hopper", "inside the tailgate", 40, 40]],
  [],
]
export const meta = {
  title: "The household round",
  place: "London · Taipei · São Paulo",
  key: [{ label: "Moving: the sack, then the plate", mark: "accent" }, { label: "Schematic", mark: "schematic" }],
  timing: "Timing is schematic, not measured",
  sources: ["LON-27", "TPE-08", "SAO-09"],
}
