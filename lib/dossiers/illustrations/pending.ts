// Figures in transit. Both lists end empty; while a figure is on one, the tests say so by name rather than pass
// it silently.
//
//   render      still carries the clips of its previous render: made before the scene was reworked and before the
//               delivery pipeline (content-hashed names, tagged BT.709, quality floor, budgets). Its hash, its
//               files and its budgets are not checked, and the build accepts it as it is.
//   continuity  its scene has not yet passed the continuity check (continuity.ts).
export const PENDING = {
  render: ["pneumatic", "sack-to-hopper", "side-loader-arm", "small-vehicles-water", "trade-street"],
  continuity: ["bin-lifter-rear", "crane-underground", "one-street", "pneumatic", "sack-to-hopper", "side-loader-arm", "small-vehicles-water", "trade-street"],
}
