// The words and the labels of a figure: what the page prints around the render. Editing them does not
// change a pixel, so this file is not part of the render hash (render-config.ts); `npm run render:meta` refreshes
// the manifest. The words are drafts until the copy is final.
export const steps = [[0, 4.2], [4.2, 6.4], [6.4, 9.8], [9.8, 16]]
export const captions = [
  { n: 1, title: "One container is out", body: "The lorry pulls up and idles. The collector wheels out the one container left at the kerb, tips it and puts it back." },
  { n: 2, title: "The next is not out", body: "Containers are kept indoors and are out only if the business remembered. He knocks and waits while the engine runs." },
  { n: 3, title: "Wheeled out by hand", body: "Round stacked café tables, a bollard and a step, to the lifter; lifted and tipped." },
  { n: 4, title: "Back in, and on", body: "He wheels it back in, sits in the cab checking where to go next, engine still running, and the lorry leaves." },
]
export const callouts = [
  [["lorry", 1, "Engine idling", "", -30, 150], ["dwell", 2, "Stop of 2 to 5 min", "observed, not published", -30, 40]],
  [["door", 1, "Shut door", "kept indoors", -30, 40]],
  [["obstacle", 1, "Obstacle", "stacked tables, bollard, step", -30, -36], ["lorry", 2, "Engine idling", "", 40, 40]],
  [["cab", 1, "Checking next stop", "engine still idling", 40, -30]],
]
// The last callout goes before the lorry does: it never sits on an empty street.
export const calloutUntil = [null, null, null, 14.4]
export const meta = {
  title: "A street at dawn",
  place: "an inner-London street",
  key: [{ label: "Moving: the collector and the container", mark: "accent" }, { label: "Hatched: observed, not published", mark: "schematic" }],
  timing: "The stop's duration is observed, not published; schematic, not measured",
  sources: [],
  // The noise strip under the stage (figure.ts draws it from these segments, in clip seconds; the levels and
  // the labels live there): one segment per phase in the order the clip plays them. Arrive and leave are not measured.
  noise: [
    { phase: "arrive", from: 0, to: 1.0 }, { phase: "wheel-wait", from: 1.0, to: 2.2 }, { phase: "lift-tip", from: 2.2, to: 3.0 },
    { phase: "compact", from: 3.0, to: 3.4 }, { phase: "wheel-wait", from: 3.4, to: 8.6 }, { phase: "lift-tip", from: 8.6, to: 9.4 },
    { phase: "compact", from: 9.4, to: 9.8 }, { phase: "wheel-wait", from: 9.8, to: 12.0 }, { phase: "idle", from: 12.0, to: 14.6 },
    { phase: "leave", from: 14.6, to: 16 },
  ],
}
