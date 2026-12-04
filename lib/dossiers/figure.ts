// A ChartFigure as markup. Every chart on the site is this one <figure>:
// a headline that states the finding, the graphic, a mono source line, the
// same numbers as a table, and the CSV they came from. Plain HTML throughout:
// the table is a <details>, the download an <a>, nothing needs a script.
import { escapeXml } from "./charts/dom.ts"
import { glyphSvg } from "./charts/glyphs.ts"
import type { ChartFigure, ChartKey } from "./charts/types.ts"

const e = escapeXml

const keyHtml = (keys: ChartKey[]) =>
  keys.length
    ? `<ul data-role="key" aria-label="Key">${keys
        .map(
          (key) =>
            `<li>${
              key.glyph
                ? glyphSvg(key.glyph)
                : `<span data-swatch${key.bin ? ` data-bin="${key.bin}"` : ""}${key.hatch ? " data-hatch" : ""}${key.empty ? " data-empty" : ""} aria-hidden="true"></span>`
            }${e(key.label)}</li>`,
        )
        .join("")}</ul>`
    : ""

const tableHtml = (table: ChartFigure["table"]) =>
  `<table><thead><tr>${table.columns.map((c) => `<th scope="col">${e(c)}</th>`).join("")}</tr></thead><tbody>${
    table.rows.length
      ? table.rows
          .map(
            (row) =>
              `<tr>${row.map((cell, i) => (i === 0 ? `<th scope="row">${e(cell)}</th>` : `<td>${e(cell)}</td>`)).join("")}</tr>`,
          )
          .join("")
      : `<tr><td colspan="${table.columns.length}">No rows yet.</td></tr>`
  }</tbody></table>`

export const figureHtml = (chart: ChartFigure) => {
  const slug = chart.id.replace("/", "-")
  const { caption } = chart
  const link = (s: { name: string; url: string }) => `<a href="${e(s.url)}">${e(s.name)}</a>`
  // A chart built from a few sources names them in the line; one built from
  // dozens (every city's own pages) folds them into a list, so the caption stays
  // a caption.
  const sources =
    caption.source.length === 0
      ? "none yet"
      : caption.source.length <= 3
        ? caption.source.map(link).join("; ")
        : `<details data-role="sources"><summary>${caption.source.length} published sources</summary><ul>${caption.source.map((s) => `<li>${link(s)}</li>`).join("")}</ul></details>`

  return [
    `<figure data-chart="${e(chart.id)}" data-width="${chart.width}" id="fig-${e(slug)}" aria-labelledby="fig-${e(slug)}-headline">`,
    `<p data-role="headline" id="fig-${e(slug)}-headline">${e(chart.headline)}</p>`,
    chart.empty ? `<p data-role="empty">${e(chart.empty)}</p>` : "",
    keyHtml(chart.keys),
    `<div data-role="plots">${chart.plots
      .map(
        (plot) =>
          `<div data-plot>${plot.title ? `<p data-role="panel">${e(plot.title)}</p>` : ""}${
            plot.narrow
              ? `<div data-view="wide">${plot.svg}</div><div data-view="narrow">${plot.narrow}</div>`
              : plot.svg
          }${plot.note ? `<p data-role="note">${e(plot.note)}</p>` : ""}</div>`,
      )
      .join("")}</div>`,
    `<figcaption data-role="source"><span>Source: ${sources}</span> <span>Year: ${e(caption.year)}</span> <span>Unit: ${e(caption.unit)}</span>${caption.note ? ` <span>${e(caption.note)}</span>` : ""}</figcaption>`,
    `<details data-role="table"><summary>Data table <span>(${chart.table.rows.length} rows)</span></summary><div>${tableHtml(chart.table)}</div></details>`,
    `<p data-role="download"><a href="${e(chart.csv.href)}" download="${e(chart.csv.filename)}">Download the CSV</a></p>`,
    `</figure>`,
  ].join("")
}
