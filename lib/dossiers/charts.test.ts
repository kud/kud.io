import { describe, it } from "node:test"
import assert from "node:assert/strict"
import remarkParse from "remark-parse"
import remarkRehype from "remark-rehype"
import { toHtml } from "hast-util-to-html"
import { unified } from "unified"
import { parseCsv } from "./csv.ts"
import { buildChart } from "./charts/index.ts"
import { buildResidualFrequency } from "./charts/residual-frequency.ts"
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

  it("keeps every bar inside the twin's scale, however large the largest figure", () => {
    const big = buildWorldMap({
      dossier: "waste-collection",
      table: world("FRA,France,2020,1524,test\nIND,India,2019,90,test\n"),
      sources,
    })
    const widths = [...big.plots[1].svg.matchAll(/<rect[^>]* width="([\d.]+)"/g)].map((m) => Number(m[1]))
    assert.ok(widths.length > 0)
    // viewBox 430 wide, 156 + 50 of margin: the widest bar is the plot area, never more.
    assert.ok(Math.max(...widths) <= 430 - 156 - 50 + 0.5, `widest bar ${Math.max(...widths)}`)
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
    assert.equal(
      chart.headline,
      "2 of 2 cities publish a fixed weekly pattern that fits a grid; the rest publish set-out windows, sectors or booking rules.",
    )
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

describe("schedule strip, with rows as published", () => {
  const rows = [
    "Paris 11e,FRA,recycling,kerbside_bin,Mon;Wed;Fri|Tue;Thu;Sat,17:00-23:00,3,test,2024-06-06",
    "Paris 11e,FRA,residual,kerbside_bin,Mon;Tue;Wed;Thu;Fri;Sat;Sun,17:00-23:00,7,test,2024-06-06",
    "Stockholm,SWE,residual,kerbside_bin,Mon;Tue;Wed;Thu;Fri,,1,test,2024-02-19",
    "Stockholm,SWE,residual,kerbside_bag,Mon;Tue;Wed;Thu;Fri,,1,test,2024-02-19",
    "New York City,USA,residual,kerbside_bin,Mon;Thu|Tue;Fri,after 18:00 until midnight,2-3,test,2026-12-04",
  ].join("\n")
  const chart = buildScheduleStrip({ dossier: "waste-collection", table: parseCsv(cityHeader + rows), sources })

  it("draws only fixed weekly patterns, and says how many rows it left for the table", () => {
    assert.equal(chart.plots.length, 3) // Paris 11e, Stockholm, key
    assert.match(chart.plots[0].title ?? "", /Paris 11e · as of 2024 · 1 more row in the table/)
    assert.equal(chart.table.rows.length, 5)
    assert.ok(chart.table.rows.some((row) => row[3] === "Mon;Wed;Fri|Tue;Thu;Sat"), "alternatives stay verbatim in the table")
  })

  it("prints a stream's windows once, joined, so they cannot overprint", () => {
    const two = buildScheduleStrip({
      dossier: "waste-collection",
      table: parseCsv(
        cityHeader +
          "London - Westminster,GBR,residual,kerbside_bag,Mon;Tue,19:00-20:00,2,test,2026-01-01\n" +
          "London - Westminster,GBR,residual,kerbside_bag,Mon;Tue,06:00-07:00,2,test,2026-01-01\n",
      ),
      sources,
    })
    assert.match(two.plots[0].svg, />06:00–07:00 \/ 19:00–20:00</)
    assert.equal((two.plots[0].svg.match(/>06:00–07:00/g) ?? []).length, 1)
  })

  it("draws a bin and a bag on the same day side by side", () => {
    assert.match(chart.plots[1].svg, /Stockholm, residual: Kerbside bin/)
    assert.match(chart.plots[1].svg, /Stockholm, residual: Kerbside bag/)
  })
})

describe("residual frequency", () => {
  const rows = [
    "Paris 11e,FRA,residual,kerbside_bin,Mon;Tue;Wed;Thu;Fri;Sat;Sun,17:00-23:00,7,test,2024-06-06",
    "London - Westminster,GBR,residual,kerbside_bag,Mon;Tue;Wed;Thu;Fri;Sat;Sun,19:00-20:00,7,test,undated (acc. 2026-12-04)",
    "London - Westminster,GBR,residual,kerbside_bag,Mon;Tue;Wed;Thu;Fri;Sat;Sun,06:00-07:00,7,test,undated (acc. 2026-12-04)",
    "London - Tower Hamlets,GBR,residual,kerbside_bag,,out by 07:00 (day by postcode),1,test,undated (acc. 2026-12-04)",
    "London - Tower Hamlets,GBR,residual,kerbside_bag,Mon;Tue;Wed;Thu;Fri;Sat;Sun,2-hour set-out band; collected twice daily,14,test,2024-10-30",
    "New York City,USA,residual,kerbside_bin,Mon;Thu|Tue;Fri,after 18:00 until midnight,2-3,test,2026-12-04",
    "Barcelona,ESP,residual,kerbside_bin,,20:00-22:00 (resident deposit window),,test,2026-03-06",
    "Paris 11e,FRA,food,drop_off,,access 24h/24 7j/7,3,test,2025-12-31",
  ].join("\n")
  const chart = buildResidualFrequency({ dossier: "waste-collection", table: parseCsv(cityHeader + rows), sources })

  it("puts Paris 11e and London in their own lead panel, ahead of the other cities", () => {
    assert.deepEqual(chart.plots.map((plot) => plot.title), ["Paris 11e against London", "Other cities"])
    assert.match(chart.plots[0].svg, /Paris 11e · kerbside bin/)
    assert.doesNotMatch(chart.plots[0].svg, /Barcelona/)
  })

  it("folds a long source list into a disclosure and keeps a short one in the line", () => {
    const many = Array.from({ length: 5 }, (_, i) => ({ name: `Source ${i}`, url: `https://example.org/${i}` }))
    const long = figureHtml({ ...chart, caption: { ...chart.caption, source: many } })
    assert.match(long, /<details data-role="sources"><summary>5 published sources<\/summary>/)
    const short = figureHtml({ ...chart, caption: { ...chart.caption, source: many.slice(0, 2) } })
    assert.doesNotMatch(short, /data-role="sources"/)
    assert.match(short, /Source: <a href="https:\/\/example.org\/0">Source 0<\/a>; <a/)
  })

  it("keeps only the residual stream", () => {
    assert.equal(chart.table.rows.length, 7)
    assert.ok(chart.table.rows.every((row) => row[1] === "Residual"))
  })

  it("labels two schedules of one system apart by what was published", () => {
    assert.match(chart.plots[0].svg, /Tower Hamlets · kerbside bag · out by 07:00/)
    assert.match(chart.plots[0].svg, /Tower Hamlets · kerbside bag · 2-hour set-out band/)
  })

  it("collapses an identical schedule into one bar but keeps one bar per sampled window", () => {
    // Westminster's two sampled streets differ by window, so two bars; both stay in the table.
    assert.match(chart.plots[0].svg, /Westminster · kerbside bag · 19:00-20:00/)
    assert.match(chart.plots[0].svg, /Westminster · kerbside bag · 06:00-07:00/)
  })

  it("tells two frequencies of one system apart by the frequency when nothing else differs", () => {
    const stockholm = buildResidualFrequency({
      dossier: "waste-collection",
      table: parseCsv(
        cityHeader +
          "Stockholm,SWE,residual,kerbside_bin,Mon;Tue;Wed;Thu;Fri,,0.5,test,2024-02-19\n" +
          "Stockholm,SWE,residual,kerbside_bin,Mon;Tue;Wed;Thu;Fri,,1,test,2024-02-19\n",
      ),
      sources,
    })
    assert.match(stockholm.plots[0].svg, /Stockholm · kerbside bin · 0.5 a week/)
    assert.match(stockholm.plots[0].svg, /Stockholm · kerbside bin · 1 a week/)
  })

  it("draws a range as a solid bar plus a hatched extension, and labels it", () => {
    const rest = chart.plots[1].svg
    assert.match(rest, /fill="url\(#waste-collection-residual-frequency-range-1\)"/)
    assert.match(rest, />2–3</)
  })

  it("marks a missing frequency not published, with no bar and no estimate", () => {
    const rest = chart.plots[1].svg
    assert.match(rest, />not published</)
    assert.doesNotMatch(rest, /Barcelona[^<]*: \d/)
  })

  it("states the finding and its gaps in the headline", () => {
    assert.equal(
      chart.headline,
      "Residual waste is collected between 1 and 14 times a week across 6 published schedules; 1 publishes no frequency.",
    )
  })

  it("renders from CSS variables only, and an empty state with no rows", () => {
    assert.match(chart.plots[0].svg, /fill="var\(--seq-3\)"/)
    const empty = buildResidualFrequency({ dossier: "waste-collection", table: parseCsv(cityHeader), sources })
    assert.match(empty.empty ?? "", /No residual-waste schedule/)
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
