// The words and the labels of a figure: what the page prints around the render. Editing them does not
// change a pixel, so this file is not part of the render hash (render-config.ts); `npm run render:meta` refreshes
// the manifest. The words are drafts until the copy is final.
export const steps = [[0, 3], [3, 6], [6, 9], [9, 12]]
export const captions = [
  { n: 1, title: "One street, six systems", body: "The same street under six systems, seen from above at one scale. The trucks arrive at one end." },
  { n: 2, title: "Stops and trails", body: "Each band on the carriageway is a stop, as long as the time the truck stands. Each trail is a crew walking from truck to bin and back." },
  { n: 3, title: "What is published", body: "A band is solid where its time is published: about 60 seconds a point for the side loader, about 5 minutes for the crane. The rest is hatched." },
  { n: 4, title: "Trade waste", body: "Several carriers stop in turn on a trade street. A zone or a public round sends one truck: New York has 20 commercial waste zones of 3 carters each." },
]
export const callouts = [
  [["london", 1, "London household", "the crew fetches the bins", -30, -70], ["pipe", 2, "The pipe", "the truck leaves the street", 40, 36]],
  [["paris", 1, "Paris", "bins out, crew on the step", -30, -36], ["underground", 2, "Underground", "one stop a block", 40, 36]],
  [["side", 1, "Side loader", "about 60 s a point", -30, -30], ["blocked", 2, "Blocked lane", "while the truck stands", 40, 30]],
  [["carriers", 1, "Several carriers", "in turn, one street", -30, -24], ["zoned", 2, "One truck", "zone or public round", 40, 24]],
]
// The six panels, named on the picture for the whole figure: [anchor, text, dx, dy] (stage pixels from the anchor).
export const anchors = {
  "p-london": [6, 0.2, -1.6], "p-paris": [18.6, 0.2, -1.6], "p-side": [31.2, 0.2, -1.6], "p-underground": [43.8, 0.2, -1.6],
  "p-pipe": [56.4, 0.2, -1.6], "p-trade": [8, 0.2, 51.8],
}
export const labels = [
  ["p-london", "London", 0, 0], ["p-paris", "Paris", 0, 0], ["p-side", "Side loader", 0, 0], ["p-underground", "Underground", 0, 0],
  ["p-pipe", "Pipe", 0, 0], ["p-trade", "Trade waste", 0, 0],
]
export const meta = {
  title: "Same street, every system",
  place: "London · Paris · São Paulo · Amsterdam · Stockholm · New York",
  key: [{ label: "Moving: the truck's stops", mark: "accent" }, { label: "Hatched: not published", mark: "schematic" }],
  timing: "Published: side loader about 60 s a point, New York about 1 min, the crane about 5 min",
  sources: ["SAO-15", "NYC-13", "AMS-03", "NYC-07", "NYC-34", "NYC-36", "PAR-01", "PAR-02"],
}
