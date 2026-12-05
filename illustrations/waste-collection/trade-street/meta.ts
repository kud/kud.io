// The words and the labels of a figure: what the page prints around the render. Editing them does not
// change a pixel, so this file is not part of the render hash (render-config.ts); `npm run render:meta` refreshes
// the manifest. The words are drafts until the copy is final.
export const steps = [[0, 3.8], [3.8, 5.5], [5.5, 8.97], [8.97, 16.4]]
export const captions = [
  { n: 1, title: "Fetched from the door", body: "The lorry pulls up and idles. The collector fetches the first container from a restaurant door, tips it and wheels it back in." },
  { n: 2, title: "The next door is shut", body: "Containers are kept indoors. He knocks and waits for someone to open up while the engine runs." },
  { n: 3, title: "Wheeled out by hand", body: "Round stacked café tables, a bollard and a step, to the lifter; lifted and tipped." },
  { n: 4, title: "Back in, and on", body: "He wheels it back in, sits in the cab checking where to go next, engine still running, and the lorry leaves." },
]
export const callouts = [
  [["lorry", 1, "Engine idling", "", -30, 150], ["dwell", 2, "Stop of 2 to 5 min", "observed, not published", 40, 70]],
  [["door", 1, "Shut door", "kept indoors", -30, -110]],
  [["obstacle", 1, "Obstacle", "stacked tables, bollard, step", -30, 84], ["lorry", 2, "Engine idling", "", -30, 150]],
  [["cab", 1, "Checking next stop", "engine still idling", 40, -130]],
]
// The last callout goes before the lorry does: it never sits on an empty street.
export const calloutUntil = [null, null, null, 15.2]
export const meta = {
  title: "A street at dawn",
  place: "an inner-London street",
  key: [{ label: "Moving: the collector and the container", mark: "accent" }, { label: "Hatched: observed, not published", mark: "schematic" }],
  timing: "The stop's duration is observed, not published; schematic, not measured",
  sources: [],
  // The noise strip under the stage (figure.ts draws it from these segments, in clip seconds; the levels and
  // the labels live there): one segment per phase in the order the clip plays them. Arrive and leave are not measured.
  noise: [
    { phase: "arrive", from: 0, to: 0.45 }, { phase: "wheel-wait", from: 0.45, to: 1.2 }, { phase: "lift-tip", from: 1.2, to: 2.06 },
    { phase: "compact", from: 2.06, to: 2.4 }, { phase: "wheel-wait", from: 2.4, to: 7.72 }, { phase: "lift-tip", from: 7.72, to: 8.58 },
    { phase: "compact", from: 8.58, to: 8.92 }, { phase: "wheel-wait", from: 8.92, to: 14.65 }, { phase: "idle", from: 14.65, to: 15.2 },
    { phase: "leave", from: 15.2, to: 16.4 },
  ],
}
