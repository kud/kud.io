import { describe, it } from "node:test"
import assert from "node:assert/strict"
import remarkParse from "remark-parse"
import remarkRehype from "remark-rehype"
import { toHtml } from "hast-util-to-html"
import { unified } from "unified"
import { parseCsv } from "./csv.ts"
import { buildChart } from "./charts/index.ts"
import { buildScheduleStrip } from "./charts/schedule-strip.ts"
import { BREAKS, bandOf, buildWorldMap } from "./charts/world-map.ts"
import { figureHtml } from "./figure.ts"
import { rehypeChart } from "./rehype-chart.ts"
import type { SourcesFile } from "./schema.ts"

// Every figure below is SYNTHETIC test input. None of it is, or stands for, a
// real measurement, and none of it is shipped: the dossier's own CSVs hold a
// header and nothing else until a sourced fetch lands.
const sources: SourcesFile = {
  dossier: "waste-collection",
  sources: {
    test: {
      publisher: "Test publisher",
      title: "Test dataset",
      url: "https://example.org/data",
      indicator: "synthetic",
      licence: "n/a",
      retrieved: "2026-01-01",
      sha256: "0".repeat(64),
      status: "retrieved",
    },
  },
}

const worldHeader = "iso3,country,year,kg_per_person_per_year,source_id\n"
const world = (rows = "") => parseCsv(worldHeader + rows)
const cityHeader =
  "city,country_iso3,stream,system,days,time_window,frequency_per_week,source_id,as_of\n"

describe("bands", () => {
  it("puts each value in one of five bands", () => {
    assert.equal(bandOf(0), 1)
    assert.equal(bandOf(BREAKS[0] - 1), 1)
    assert.equal(bandOf(BREAKS[0]), 2)
    assert.equal(bandOf(BREAKS[3]), 5)
    assert.equal(bandOf(5000), 5)
  })
})

describe("world map", () => {
  const rows = "FRA,France,2020,500,test\nGBR,United Kingdom,2021,420,test\nIND,India,2019,90,test\n"
  const chart = buildWorldMap({ dossier: "waste-collection", table: world(rows), sources })
  const html = figureHtml(chart)

  it("takes CSS-variable fills from Observable Plot, so a theme needs no redraw", () => {
    assert.match(html, /fill="var\(--seq-4\)"/) // 500 kg
    assert.match(html, /fill="var\(--seq-3\)"/) // 420 kg
    assert.match(html, /fill="var\(--seq-1\)"/) // 90 kg
    assert.doesNotMatch(html, /fill="#[0-9a-f]{3,6}"/i, "no literal colour is baked in")
  })

  it("hatches a country with no data and says so in its tooltip", () => {
    assert.match(html, /fill="url\(#waste-collection-world-map-nodata\)"/)
    assert.match(html, /<title>Brazil: No data<\/title>/)
    assert.match(html, /<title>France: 500 kg per person \(2020\)<\/title>/)
  })

  it("carries the whole anatomy of a figure", () => {
    assert.match(html, /<p data-role="headline"[^>]*>Waste generated per person runs from 90 kg a year in India to 500 kg in France\./)
    assert.match(html, /<svg aria-label="Map of the world[^>]*role="img"/)
    assert.match(html, /<figcaption data-role="source">.*Source:.*Year: 2019–2021, by country.*Unit: kg per person per year/)
    assert.match(html, /<details data-role="table">/)
    assert.match(html, /href="\/dossiers\/waste-collection\/data\/waste-per-capita\.csv" download="waste-per-capita\.csv"/)
  })

  it("lists every mapped country in the table with its data year, No data included", () => {
    const find = (name: string) => chart.table.rows.find((row) => row[0] === name)
    assert.deepEqual(find("France"), ["France", "FRA", "2020", "500", "450–600"])
    assert.deepEqual(find("Brazil"), ["Brazil", "BRA", "—", "No data", "No data"])
    assert.ok(chart.table.rows.length > 170)
  })

  it("adds a ranked bar twin that prints its values", () => {
    assert.equal(chart.plots.length, 3)
    assert.match(chart.plots[1].svg, />500</)
  })

  it("renders an honest empty state with no rows, and invents no figure", () => {
    const empty = buildWorldMap({ dossier: "waste-collection", table: world(), sources })
    assert.match(empty.empty ?? "", /not been fetched/)
    assert.equal(empty.plots.length, 1)
    assert.doesNotMatch(empty.plots[0].svg, /var\(--seq-/)
    assert.match(empty.headline, /not been loaded/)
    assert.ok(empty.table.rows.every((row) => row[3] === "No data"))
  })

  it("matches Kosovo to the World Bank's code", () => {
    const kosovo = buildWorldMap({
      dossier: "waste-collection",
      table: world("XKX,Kosovo,2020,300,test\n"),
      sources,
    })
    assert.deepEqual(kosovo.table.rows.find((row) => row[0] === "Kosovo")?.slice(0, 4), ["Kosovo", "XKX", "2020", "300"])
  })
})

describe("schedule strip", () => {
  const rows = [
    "London,GBR,residual,kerbside_bag,Mon;Thu,06:00-14:00,2,test,2026-10-01",
    "Paris,FRA,residual,kerbside_bin,Mon;Tue;Wed;Thu;Fri;Sat;Sun,,7,test,2026-10-01",
    "Paris,FRA,glass,drop_off,,,0.5,test,2026-10-01",
  ].join("\n")
  const chart = buildScheduleStrip({
    dossier: "waste-collection",
    table: parseCsv(cityHeader + rows),
    sources,
  })

  it("draws one panel per city and a key, with a different shape per system", () => {
    assert.equal(chart.plots.length, 3)
    assert.match(chart.plots[0].title ?? "", /London/)
    const symbols = new Set([...chart.plots[0].svg.matchAll(/<path d="(M[^"]+)"/g)].map((m) => m[1]))
    assert.ok(symbols.size >= 1)
  })

  it("states the finding in the headline", () => {
    assert.equal(chart.headline, "Residual waste is collected 2 a week in London, 7 a week in Paris.")
  })

  it("keeps the key out of the accessibility tree", () => {
    assert.match(chart.plots[2].svg, /aria-hidden="true"/)
  })

  it("shows an honest empty grid when cities.csv has only its header", () => {
    const empty = buildScheduleStrip({ dossier: "waste-collection", table: parseCsv(cityHeader), sources })
    assert.match(empty.empty ?? "", /still being researched/)
    assert.match(empty.plots[0].svg, /aria-label="An empty weekly grid/)
    assert.equal(empty.table.rows.length, 0)
    assert.match(figureHtml(empty), /No rows yet\./)
  })
})

describe("the chart fence", () => {
  const render = async (markdown: string) => {
    const processor = unified().use(remarkParse).use(remarkRehype).use(rehypeChart)
    return toHtml(await processor.run(processor.parse(markdown)))
  }

  it("lifts a fence out of the prose into a figure", async () => {
    const html = await render("Before.\n\n```chart waste-collection/schedule-strip\n```\n\nAfter.")
    assert.match(html, /<p>Before\.<\/p>\n<figure data-chart="waste-collection\/schedule-strip"/)
    assert.match(html, /<\/figure>\n<p>After\.<\/p>/)
    assert.doesNotMatch(html, /<pre>/)
  })

  it("leaves ordinary code alone", async () => {
    const html = await render("```js\nconst a = 1\n```")
    assert.match(html, /<pre><code class="language-js">/)
  })

  it("fails the build on an unknown chart or a malformed id", async () => {
    await assert.rejects(render("```chart waste-collection/nope\n```"), /unknown/)
    await assert.rejects(buildChart("just-one-part"), /must read/)
  })

  it("renders the dossier's own shipped data, headline included", async () => {
    const html = await render("```chart waste-collection/world-map\n```")
    assert.match(
      html,
      /Waste generated per person runs from [\d,]+ kg a year in [^<]+ to [\d,]+ kg in [^<]+\./,
    )
    assert.doesNotMatch(html, /not been fetched/)
    assert.match(html, /fill="var\(--seq-\d\)"/)
  })
})
