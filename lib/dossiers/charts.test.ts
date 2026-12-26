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
import { BREAKS, MICRO, MICRO_KEY, bandLabels, bandOf, buildWorldMap } from "./charts/world-map.ts"
import { buildFleetMatrix, cellOf, MATRIX } from "./charts/fleet-matrix.ts"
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
    const widths = [...big.plots[1].svg.matchAll(/data-bar data-bin="\d" style="width:([\d.]+)%"/g)].map((m) => Number(m[1]))
    assert.ok(widths.length > 0)
    // Bars are a share of the track: the largest figure fills it, nothing passes it.
    assert.equal(Math.max(...widths), 100)
  })

  it("adds a ranked bar twin that prints its values", () => {
    assert.equal(chart.plots.length, 3)
    assert.match(chart.plots[1].svg, /data-value>500</)
  })

  it("names the top band from the data's own largest figure", () => {
    const big = buildWorldMap({
      dossier: "waste-collection",
      table: world("FRA,France,2020,1524,test\nIND,India,2019,90,test\n"),
      sources,
    })
    assert.equal(big.keys[4].label, "600–1,524")
    assert.equal(big.table.rows.find((row) => row[0] === "France")?.[4], "600–1,524")
    assert.equal(bandLabels(500)[4], "600 or more", "open-ended when nothing reaches the last edge")
    assert.equal(bandLabels()[4], "600 or more")
  })

  it("marks a territory the map cannot draw, in the lists and the table, and says what the mark means", () => {
    // The 110m atlas has no British Virgin Islands.
    const micro = buildWorldMap({
      dossier: "waste-collection",
      table: world("FRA,France,2020,500,test\nVGB,British Virgin Islands,2019,1524,test\n"),
      sources,
    })
    assert.match(micro.plots[1].svg, new RegExp(`British Virgin Islands\u00a0<span data-micro>${MICRO}</span>`))
    assert.doesNotMatch(micro.plots[1].svg, new RegExp(`France\u00a0`))
    assert.equal(micro.plots[1].note, MICRO_KEY)
    assert.equal(MICRO_KEY, "◇ too small to draw on the map")
    assert.deepEqual(micro.table.rows.find((row) => row[1] === "VGB"), [`British Virgin Islands ${MICRO}`, "VGB", "2019", "1,524", "600–1,524"])
    // A list with no such territory carries no key.
    assert.equal(chart.plots[1].note, undefined)
  })

  it("puts every row of the CSV in the table, drawn or not", () => {
    const rows = ["FRA,France,2020,500,test", "VGB,British Virgin Islands,2019,1524,test", "NRU,Nauru,2019,49,test"]
    const three = buildWorldMap({ dossier: "waste-collection", table: world(rows.join("\n") + "\n"), sources })
    for (const iso of ["FRA", "VGB", "NRU"]) assert.ok(three.table.rows.some((row) => row[1] === iso), iso)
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
  const html = figureHtml(chart)

  it("draws one panel per city, a different glyph per system, at one size", () => {
    assert.equal(chart.plots.length, 2)
    assert.match(chart.plots[0].title ?? "", /London/)
    const glyphs = [...html.matchAll(/<svg data-glyph viewBox="0 0 12 12"/g)]
    assert.ok(glyphs.length > 0)
    assert.doesNotMatch(html, /<svg data-glyph[^>]*(width|height)=/, "size is the stylesheet's alone")
    assert.match(chart.plots[0].svg, /<title>London, residual: Kerbside bag, Mon Thu, 06:00–14:00<\/title>/)
  })

  it("states the finding in the headline", () => {
    assert.equal(
      chart.headline,
      "2 of 2 cities publish a fixed weekly pattern that fits a grid; the rest publish set-out windows, sectors or booking rules.",
    )
  })

  it("says the key once, above the first grid, with a glyph for each system drawn", () => {
    assert.equal((html.match(/data-role="key"/g) ?? []).length, 1)
    assert.ok(html.indexOf('data-role="key"') < html.indexOf("data-grid"))
    assert.deepEqual(
      chart.keys.filter((key) => key.glyph).map((key) => key.glyph),
      ["kerbside_bag", "kerbside_bin"],
    )
    assert.ok(chart.keys.some((key) => key.hatch), "the hatched bar is in the key")
    assert.ok(chart.keys.some((key) => key.empty), "so is a day with no collection")
  })

  it("hides a stream no row mentions, and leaves a day with no collection blank", () => {
    const london = chart.plots[0].svg
    assert.doesNotMatch(london, /Recycling|Food|Glass|Bulky/)
    // Seven cells, two of them marked: Mon and Thu.
    const cells = [...london.matchAll(/<span data-cell>(.*?)<\/span>/g)].map((m) => m[1])
    assert.equal(cells.length, 7)
    assert.deepEqual(cells.map((cell) => cell !== ""), [true, false, false, true, false, false, false])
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
    "Paris 11e,FRA,glass,kerbside_bin,Tue,14:00-20:00,1,test,2024-06-06",
    "Paris 11e,FRA,glass,drop_off,,24h/24,,test,2024-06-06",
    "Stockholm,SWE,residual,kerbside_bin,Mon;Tue;Wed;Thu;Fri,,1,test,2024-02-19",
    "Stockholm,SWE,residual,kerbside_bag,Mon;Tue;Wed;Thu;Fri,,1,test,2024-02-19",
    "New York City,USA,residual,kerbside_bin,Mon;Thu|Tue;Fri,after 18:00 until midnight,2-3,test,2026-12-04",
  ].join("\n")
  const chart = buildScheduleStrip({ dossier: "waste-collection", table: parseCsv(cityHeader + rows), sources })
  const paris = chart.plots[0].svg

  it("draws only fixed weekly patterns, and keeps the other rows for the table", () => {
    assert.equal(chart.plots.length, 2) // Paris 11e, Stockholm; New York has nothing to draw
    assert.equal(chart.plots[0].title, "Paris 11e · as of 2024")
    assert.equal(chart.table.rows.length, 7)
    assert.ok(chart.table.rows.some((row) => row[3] === "Mon;Wed;Fri|Tue;Thu;Sat"), "alternatives stay verbatim in the table")
  })

  it("draws a stream that is not a weekly pattern as one hatched bar, never blank cells", () => {
    // Recycling is two alternatives: a bar across the week, no cells of its own.
    assert.match(paris, /data-row data-rule><span data-stream>Recycling<\/span><span data-rule-bar><span>in the table<\/span><\/span>/)
    const recycling = paris.slice(paris.indexOf("Recycling"), paris.indexOf("Glass"))
    assert.doesNotMatch(recycling, /data-cell/)
  })

  it("draws a stream with both a weekly pattern and a rule as cells plus a slim bar", () => {
    const glass = paris.slice(paris.indexOf("Glass"))
    assert.match(glass, /data-cell/)
    assert.match(glass, /data-slim><span>1 more rule in the table<\/span>/)
  })

  it("prints each of a stream's windows on a line of its own, once", () => {
    const two = buildScheduleStrip({
      dossier: "waste-collection",
      table: parseCsv(
        cityHeader +
          "London - Westminster,GBR,residual,kerbside_bag,Mon;Tue,19:00-20:00,2,test,2026-01-01\n" +
          "London - Westminster,GBR,residual,kerbside_bag,Mon;Tue,06:00-07:00,2,test,2026-01-01\n",
      ),
      sources,
    })
    assert.match(two.plots[0].svg, /<span data-hours><span>06:00–07:00<\/span><span>19:00–20:00<\/span><\/span>/)
    assert.equal((two.plots[0].svg.match(/>06:00–07:00</g) ?? []).length, 1)
  })

  it("draws a bin and a bag on the same day side by side, at the same size", () => {
    const stockholm = chart.plots[1].svg
    assert.match(stockholm, /Stockholm, residual: Kerbside bin/)
    assert.match(stockholm, /Stockholm, residual: Kerbside bag/)
    assert.match(stockholm, /<span data-cell><svg data-glyph[^>]*>.*?<\/svg><svg data-glyph/)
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

  it("carries a phone view: label above its bar, the value in a column of its own", () => {
    const narrow = chart.plots[1].narrow ?? ""
    assert.match(narrow, /<p data-label>New York City · kerbside bin<\/p><span data-track><span data-bar style="width:14\.28[0-9]*%"><\/span><span data-bar-range style="left:14\.28[0-9]*%;width:7\.14[0-9]*%"><\/span><\/span><span data-value>2–3<\/span>/)
    assert.match(narrow, /<p data-unpublished>not published<\/p>/)
    assert.doesNotMatch(narrow, /Barcelona[^<]*<\/p><span data-track>/, "a gap has no bar")
    const html = figureHtml(chart)
    assert.match(html, /<div data-view="wide"><svg/)
    assert.match(html, /<div data-view="narrow"><div data-bars>/)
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

describe("fleet matrix", async () => {
  const { fleetMatrix } = await import("./charts/fleet-matrix.ts")
  const chart = await fleetMatrix("waste-collection")
  const html = figureHtml(chart)
  const cell = (city: string, column: string) => {
    const row = chart.plots[0].svg.split('<div data-mrow>').find((part) => part.startsWith(`<p data-city>${city}</p>`)) ?? ""
    const start = row.indexOf(`data-col="${column}"`)
    assert.ok(start >= 0, `${city} / ${column}`)
    return row.slice(row.lastIndexOf("<div data-mcell", start), row.indexOf("</div>", start))
  }

  it("has a row for every city in the data, and every pick resolves to a real row", () => {
    // fleetMatrix throws on a pick whose item is not in fleet.csv; reaching here proves none is stale.
    const cities = Object.keys(MATRIX)
    assert.equal(cities.length, 9)
    assert.equal((chart.plots[0].svg.match(/data-mrow/g) ?? []).length, 9)
  })

  it("shows a value with its year, or a hatched 'not published' with none", () => {
    const paris = cell("Paris \\(citywide\\)".replace(/\\/g, ""), "Fleet size")
    assert.match(paris, /719 vehicles/)
    assert.match(paris, /<span data-y>2019<\/span>/)
    const gap = cell("London - Tower Hamlets", "Fleet size")
    assert.match(gap, /data-gap/)
    assert.match(gap, /not published/)
    assert.doesNotMatch(gap, /data-y/)
  })

  it("gives each figure its own scope, and ranks and sums nothing", () => {
    assert.match(cell("Taipei", "Fleet size"), /sweepers and washers included/)
    assert.match(cell("New York City", "Electric"), /light and medium duty units only/)
    assert.match(chart.caption.note ?? "", /Not a comparison/)
    assert.doesNotMatch(chart.headline, /most|least|largest|smallest|total/)
  })

  it("draws Taipei's 2021–2025 series as a small sparkline in its fleet-size cell", () => {
    const taipei = cell("Taipei", "Fleet size")
    assert.match(taipei, /data-spark/)
    assert.match(taipei, /890 in 2021, 920 in 2022, 932 in 2023, 925 in 2024, 978 in 2025/)
    assert.match(taipei, /<span data-years>2021–2025<\/span>/)
    assert.equal((taipei.match(/<circle/g) ?? []).length, 5)
    // Nobody else has a series.
    assert.equal((chart.plots[0].svg.match(/data-spark/g) ?? []).length, 1)
  })

  it("states in the headline how many cities publish each column", () => {
    assert.match(chart.headline, /^Of 9 cities, \d+ publish a fleet size, \d+ an electric count or share, \d+ a main fuel and \d+ a crew size per truck\.$/)
  })

  it("keeps every figure's source in the table, one row per cell", () => {
    assert.ok(chart.table.rows.length >= 36)
    assert.ok(chart.table.rows.every((row) => row.length === chart.table.columns.length))
    assert.ok(chart.table.rows.some((row) => row[1] === "Fleet size, earlier year" && row[4] === "2021"))
    assert.match(html, /download="fleet\.csv"/)
  })

  it("fails the build on a pick that no row answers, or answers twice", () => {
    const rows = [
      { city: "A", item: "x", value: "1", unit: "vehicles", as_of: "2020", source_id: "s", note: "" },
      { city: "A", item: "y", value: "1", unit: "vehicles", as_of: "2020", source_id: "s", note: "" },
      { city: "A", item: "y", value: "2", unit: "vehicles", as_of: "2021", source_id: "s", note: "" },
    ]
    assert.throws(() => cellOf(rows, "A", { item: "nope" }), /no fleet\.csv row/)
    assert.throws(() => cellOf(rows, "A", { item: "y" }), /ambiguous/)
    assert.equal(cellOf(rows, "A", { item: "y", asOf: "2021" }).kind, "value")
    assert.equal(cellOf(rows, "A", undefined).kind, "gap")
  })

  it("renders an honest empty state with no rows", () => {
    const empty = buildFleetMatrix({ dossier: "waste-collection", table: parseCsv("city,item,value,unit,as_of,source_id,note\n"), sources })
    assert.match(empty.empty ?? "", /No fleet figure/)
    assert.equal(empty.plots.length, 0)
  })
})
