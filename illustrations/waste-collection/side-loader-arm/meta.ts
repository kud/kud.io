// The words and the labels of a figure: what the page prints around the render. Editing them does not
// change a pixel, so this file is not part of the render hash (render-config.ts); `npm run render:meta` refreshes
// the manifest. The words are drafts until the copy is final.
export const steps = [[0, 1.15], [1.15, 3.75], [3.75, 9.35], [9.35, 13.3]]
export const captions = [
  { n: 1, title: "Pull alongside", body: "The truck stops beside the container. The operator stays in the cab and works by joystick and camera." },
  { n: 2, title: "Grip", body: "The fork closes on the two lifting pins. Where the pins sit is not published, so the fork is drawn as a schematic." },
  { n: 3, title: "Lift and tip", body: "The arm lifts the container over the side and tips it into the hopper behind the cab. About a minute a lift in reality." },
  { n: 4, title: "Set back", body: "The container goes back on the same spot and the fork lets go. Nobody has left the cab." },
]
export const callouts = [
  [["cab", 1, "Operator stays in the cab", "joystick and camera", 40, 170]],
  [["grab", 1, "Grab", "lifting points: schematic", 40, -330]],
  [["container", 1, "Closed container", "São Paulo class", 40, -105], ["hopper", 2, "Top hopper", "behind the cab", 40, 160]],
  [["container", 1, "Set back on its spot", "same place", 40, -360]],
]
export const meta = {
  title: "The arm from the cab",
  place: "São Paulo · New York",
  key: [{ label: "Moving: the container", mark: "accent" }, { label: "Schematic", mark: "schematic" }],
  timing: "About 1 min a lift in reality (São Paulo, New York)",
  sources: ["SAO-15", "NYC-13", "NYC-07", "NYC-10", "NYC-15"],
}
