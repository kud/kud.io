// What a chart builder hands the figure renderer. Every dossier chart has the
// same anatomy (headline, graphic, source line, data table, CSV), so a builder
// only fills it in; lib/dossiers/figure.ts turns it into markup.
export type ChartPlot = {
  // A finished <svg> string. Colours are CSS variables, never literals, so a
  // theme change repaints it with no script.
  svg: string
  // Marks a decorative plot (a key repeating what the table already says).
  decorative?: boolean
  // A line above the plot, for a figure with one panel per city.
  title?: string
}

export type ChartKey = {
  label: string
  // Which swatch to draw: a ramp step (1–5), the hatched no-data fill, or a
  // symbol name the schedule strip also plots.
  bin?: number
  hatch?: boolean
}

export type ChartSource = { name: string; url: string }

export type ChartFigure = {
  // "<dossier>/<chart-id>", exactly as written in the fence.
  id: string
  // embed: the 860px breakout; full: the 1120px full-bleed.
  width: "embed" | "full"
  // States the finding, in a sentence.
  headline: string
  plots: ChartPlot[]
  keys: ChartKey[]
  // The mono caption: source, year, unit.
  caption: { source: ChartSource[]; year: string; unit: string; note?: string }
  table: { columns: string[]; rows: string[][] }
  csv: { href: string; filename: string }
  // Set when there is nothing to plot yet; shown in place of a finding.
  empty?: string
}
