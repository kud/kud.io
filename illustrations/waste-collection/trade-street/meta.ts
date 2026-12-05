// The words and the labels of a figure: what the page prints around the render. Editing them does not
// change a pixel, so this file is not part of the render hash (render-config.ts); `npm run render:meta` refreshes
// the manifest. Tamsin owns the words; these are drafts.
export const steps = [[0, 4.2], [4.2, 6.4], [6.4, 9.8], [9.8, 16]]
export const captions = [
  { n: 1, title: "One container is out", body: "The lorry pulls up and idles. The collector wheels out the one container left at the kerb, tips it and puts it back." },
  { n: 2, title: "The next is not out", body: "Containers are kept indoors and are out only if the business remembered. He knocks and waits while the engine runs." },
  { n: 3, title: "Wheeled out by hand", body: "Round café tables, an A-board, a bollard and a step, to the lifter; lifted and tipped." },
  { n: 4, title: "Back in, and on", body: "He wheels it back in, sits in the cab checking where to go next, engine still running, and the lorry leaves." },
]
export const callouts = [
  [["engine", 1, "Engine idling", "", 40, -36], ["dwell", 2, "Stop of 2 to 5 min", "observed, not published", -30, 40]],
  [["engine", 1, "Engine idling", "", 40, -36], ["door", 2, "Not put out", "kept indoors", -30, 40]],
  [["obstacle", 1, "Obstacle", "A-board and bollard", -30, -36], ["engine", 2, "Engine idling", "", 40, 40]],
  [["cab", 1, "Checking next stop", "engine still idling", 40, -30]],
]
export const meta = {
  fig: 1,
  title: "A street at dawn",
  place: "an inner-London street",
  key: [{ label: "Moving: the collector and the container", mark: "accent" }, { label: "Hatched: observed, not published", mark: "schematic" }],
  timing: "The stop's duration is observed, not published; schematic, not measured",
  sources: [],
  // The noise strip under the stage: one segment per phase, never in the pixels. Every level is
  // "not published" until the figures are verified at their source.
  noise: [
    { label: "Arrive", from: 0, to: 1.0 }, { label: "Idle and wait", from: 4.2, to: 6.4 }, { label: "Wheel", from: 6.4, to: 8.6 },
    { label: "Lift and tip", from: 8.6, to: 9.8 }, { label: "Compact", from: 9.8, to: 11.0 }, { label: "Idle in cab", from: 12.4, to: 14.6 }, { label: "Leave", from: 14.6, to: 16 },
  ],
}
