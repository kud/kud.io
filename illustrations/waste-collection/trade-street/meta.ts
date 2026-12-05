// The words and the labels of a figure: what the page prints around the render. Editing them does not
// change a pixel, so this file is not part of the render hash (render-config.ts); `npm run render:meta` refreshes
// the manifest. The words are drafts until the copy is final.
export const steps = [[0, 6.52], [6.52, 9.02], [9.02, 440.5 / 30], [440.5 / 30, 642 / 30]]
export const captions = [
  { n: 1, title: "Fetched from the door", body: "The lorry pulls up and idles. The collector fetches the first container from a restaurant door, tips it and wheels it back in." },
  { n: 2, title: "The next door is shut", body: "Containers are kept indoors. He knocks and waits for someone to open up while the engine runs." },
  { n: 3, title: "Wheeled out by hand", body: "He swings the 1100 L container between two bollards and a step, with the stacked café tables just beyond them. Then he starts back with the second one." },
  { n: 4, title: "Back in, and on", body: "He wheels it back in, sits in the cab checking where to go next, engine still running, and the lorry leaves." },
]
export const callouts = [
  [["lorry", 1, "Engine idling", "", -30, 150], ["dwell", 2, "Stop of 2 to 5 min", "observed, not published", 40, 70]],
  [["door", 1, "Shut door", "kept indoors", -30, -110]],
  [["obstacle", 1, "Obstacle", "stacked tables, bollard, step", -30, 140], ["lorry", 2, "Engine idling", "", -30, 150]],
  [["cab", 1, "Checking next stop", "engine still idling", 40, -130]],
]
// The last callout stays to the end: the lorry only eases forward, and the clip's last frame is that step's picture.
export const calloutUntil = [null, null, null, null]
export const meta = {
  title: "A street at dawn",
  place: "an inner-London street",
  key: [{ label: "Moving: the collector and the container", mark: "accent" }, { label: "Hatched: observed, not published", mark: "schematic" }],
  timing: "The stop's duration is observed, not published; schematic, not measured",
  sources: [],
  // The noise strip under the stage (figure.ts draws it from these segments, in clip seconds; the levels and
  // the labels live there): one segment per phase in the order the clip plays them. Arrive and leave are not measured.
  noise: [
    { phase: "arrive", from: 0, to: 0.55 }, { phase: "wheel-wait", from: 0.55, to: 1.92 }, { phase: "lift-tip", from: 1.92, to: 3.32 },
    { phase: "compact", from: 3.32, to: 4.12 }, { phase: "wheel-wait", from: 4.12, to: 12.6 }, { phase: "lift-tip", from: 12.6, to: 13.58 },
    { phase: "compact", from: 13.58, to: 14.38 }, { phase: "wheel-wait", from: 14.38, to: 18.167 }, { phase: "idle", from: 18.167, to: 19.817 },
    { phase: "leave", from: 19.817, to: 20.817 }, { phase: "idle", from: 20.817, to: 642 / 30 },
  ],
}
