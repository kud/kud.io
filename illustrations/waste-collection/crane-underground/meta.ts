// The words and the labels of a figure: what the page prints around the render. Editing them does not
// change a pixel, so this file is not part of the render hash (render-config.ts); `npm run render:meta` refreshes
// the manifest. The words are drafts until the copy is final.
export const steps = [[0.3, 2.1], [2.1, 5.35], [5.35, 11.5], [11.5, 17.8]]
export const captions = [
  { n: 1, title: "Hook the head", body: "The crane lowers its chain onto the head of the throw-in column." },
  { n: 2, title: "Lift it out", body: "The bin rises out of the pit and the two halves of the safety floor spring shut behind it." },
  { n: 3, title: "Empty from below", body: "The bin hangs from the boom tip on a taut line. A separate release opens its bottom flaps over the hopper while the bin stays held." },
  { n: 4, title: "Back into the pit", body: "Lowering presses the safety floor open again. About 5 minutes in reality, driver alone." },
]
// ---------- what the page needs to place the labels and caption the figure ----------
// One array per step, each entry [anchorKey, n, label, qualifier, dx, dy] (spec §3).
export const callouts = [
  [["head", 1, "Kinshofer head", "schematic", 40, -34], ["pit", 2, "Concrete pit", "1670 × 1670 × 2750 mm", -30, 40]],
  [["floor", 1, "Safety floor", "springs shut", 60, 30], ["cab", 2, "Low-entry cab", "first step about 0.5 m · schematic", -30, 150]],
  [["flaps", 1, "Bottom flaps", "opened by a separate release", 40, -30], ["hopper", 2, "Hopper", "front of the body", -20, 44]],
  [["floor", 1, "Safety floor", "pressed open", 60, 30]],
]
// Step 3's callouts wait until the bin is over the hopper.
// World points the labels can hang on beyond those the scene exposes: here the first step of the cab, kerb side.
export const anchors = { cab: [-2.42, 0.44, 1.3] }
export const calloutFrom = [null, null, 8.4, null]
export const meta = {
  title: "Underground container",
  place: "Amsterdam",
  key: [{ label: "Moving: the bin assembly", mark: "accent" }, { label: "Schematic", mark: "schematic" }],
  timing: "Compressed from ≈ 5 min, driver alone",
  sources: ["AMS-03", "AMS-04", "AMS-06", "STD-33"],
}
