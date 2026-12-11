// What a chart builder hands the figure renderer. Every dossier chart has the
// same anatomy (headline, graphic, source line, data table, CSV), so a builder
// only fills it in; lib/dossiers/figure.ts turns it into markup.
export type ChartPlot = {
  // Finished markup: an <svg>, or HTML where the content has to reflow (a grid,
  // a ranked list). Colours are CSS variables, never literals, so a theme
  // change repaints it with no script. The name is kept from when it was
  // always an <svg>.
  svg: string
  // A second rendering for a narrow screen (a chart whose labels cannot shrink
  // to a phone). CSS shows one view or the other; the table carries both.
  narrow?: string
  // Marks a decorative plot (a key repeating what the table already says).
  decorative?: boolean
  // A line above the plot, for a figure with one panel per city.
  title?: string
  // A line of key under the plot, for a mark that only this plot uses.
  note?: string
}

export type ChartKey = {
  label: string
  // Which swatch to draw: a ramp step (1–5), the hatched no-data fill, or a
  // symbol name the schedule strip also plots.
  bin?: number
  hatch?: boolean
  // A collection system, drawn as the glyph the schedule grid uses for it.
  glyph?: string
  // An empty bordered cell: a day with no collection.
  empty?: boolean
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
