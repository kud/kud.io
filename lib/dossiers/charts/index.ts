import { fleetMatrix } from "./fleet-matrix.ts"
import { leftBehind } from "./left-behind.ts"
import { liftInterface } from "./lift-interface.ts"
import { residualFrequency } from "./residual-frequency.ts"
import { scheduleStrip } from "./schedule-strip.ts"
import { worldMap } from "./world-map.ts"
import type { ChartFigure } from "./types.ts"

// A fence names a chart as <dossier>/<chart-id>. The chart id picks a builder
// here; the dossier picks the data directory. An id with no builder fails the
// build, since a figure that silently vanishes is worse than a red build.
export const CHARTS: Record<string, (dossier: string) => Promise<ChartFigure>> = {
  "world-map": worldMap,
  "residual-frequency": residualFrequency,
  "schedule-strip": scheduleStrip,
  "fleet-matrix": fleetMatrix,
  "left-behind": leftBehind,
  "lift-interface": liftInterface,
}

export const FENCE_ID = /^([a-z0-9][a-z0-9-]*)\/([a-z0-9][a-z0-9-]*)$/

export const buildChart = async (fence: string): Promise<ChartFigure> => {
  const match = FENCE_ID.exec(fence.trim())
  if (!match) throw new Error(`chart fence "${fence}" must read <dossier>/<chart-id>`)
  const build = CHARTS[match[2]]
  if (!build) throw new Error(`chart "${match[2]}" is unknown (known: ${Object.keys(CHARTS).join(", ")})`)
  return build(match[1])
}
