// Figures in transit. Both lists end empty; while a figure is on one, the tests say so by name rather than pass
// it silently.
//
//   render      still carries the clips of a previous render, made before its scene (or the shared figure it is
//               drawn with) was last reworked. Its hash is not checked; where that render also predates the
//               delivery pipeline (no `encode` in its manifest), neither are its files and budgets.
//   continuity  its scene has not yet passed the continuity check (continuity.ts).
export const PENDING = {
  render: ["bin-lifter-rear", "crane-underground", "one-street", "pneumatic", "sack-to-hopper", "side-loader-arm", "small-vehicles-water", "trade-street"],
  continuity: ["bin-lifter-rear", "pneumatic", "sack-to-hopper", "side-loader-arm", "trade-street"],
}
