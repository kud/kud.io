// The world context map: municipal solid waste generated per person per year,
// by country. A single-hue ramp in five bands, a hatch for "No data", and a
// ranked bar twin, so the value never rests on colour alone. Fills are CSS
// variables (--seq-1 to --seq-5, app/dossiers/dossier.module.css).
import { createRequire } from "node:module"
import * as Plot from "@observablehq/plot"
import { feature } from "topojson-client"
import type { GeometryCollection, Topology } from "topojson-specification"
import type { Feature, FeatureCollection, Geometry } from "geojson"
import { readCsv, readSources } from "../data.ts"
import { numericToIso3, resolveSources, type Source, type SourcesFile } from "../schema.ts"
import type { CsvTable } from "../csv.ts"
import { BAND, finishSvg, hatchDefs, newDocument, withDefs } from "./dom.ts"
import type { ChartFigure } from "./types.ts"

const require = createRequire(import.meta.url)

// Band edges in kg per person per year. Fixed round numbers rather than
// quantiles, so a band means the same thing in every dossier and the legend
// reads as a scale. Open choice: confirm against the real range once fetched.
export const BREAKS = [150, 300, 450, 600] as const
export const bandOf = (kg: number) => BREAKS.filter((edge) => kg >= edge).length + 1
export const BAND_LABELS = ["Under 150", "150–300", "300–450", "450–600", "600 or more"]

type Datum = { iso3: string; country: string; year: number; kg: number }

type Atlas = Topology<{ countries: GeometryCollection<{ name: string }> }>

// world-atlas 110m: Natural Earth, public domain. Features carry an ISO
// 3166-1 numeric id; Kosovo has none and is matched by name to the World
// Bank's user-assigned XKX. Antarctica is left off, as on any choropleth.
const loadCountries = () => {
  const atlas = require("world-atlas/countries-110m.json") as Atlas
  const collection = feature(atlas, atlas.objects.countries) as FeatureCollection<
    Geometry,
    { name: string }
  >
  return collection.features
    .filter((item) => String(item.id) !== "010")
    .map((item) => ({
      feature: item,
      iso3: item.id
        ? numericToIso3(String(item.id).padStart(3, "0"))
        : item.properties.name === "Kosovo"
          ? "XKX"
          : undefined,
      name: item.properties.name,
    }))
}

const fmt = (n: number) => Math.round(n).toLocaleString("en-GB")

// Both twins share one scale, up to the largest figure, so their bars compare.
const rankingPlot = (rows: Datum[], label: string, id: string, max: number) => {
  const height = rows.length * 21 + 12
  const svg = Plot.plot({
    document: newDocument(),
    width: 430,
    height,
    marginTop: 4,
    marginBottom: 8,
    marginLeft: 156,
    marginRight: 50,
    style: { background: "transparent", color: "inherit", fontFamily: "var(--mono)", fontSize: "11px", overflow: "visible" },
    x: { axis: null, domain: [0, max] },
    y: { label: null, domain: rows.map((row) => row.country), tickSize: 0 },
    marks: [
      Plot.barX(rows, {
        x: "kg",
        y: "country",
        fill: (row: Datum) => BAND(bandOf(row.kg)),
        stroke: "var(--fg-3)",
        strokeWidth: 0.75,
        insetTop: 2,
        insetBottom: 2,
        title: (row: Datum) => `${row.country}: ${fmt(row.kg)} kg per person (${row.year})`,
      }),
      Plot.text(rows, {
        x: "kg",
        y: "country",
        text: (row: Datum) => fmt(row.kg),
        dx: 5,
        textAnchor: "start",
        fill: "currentColor",
      }),
    ],
  })
  void id
  return finishSvg(svg as never, { label })
}

export const buildWorldMap = ({
  dossier,
  table,
  sources,
}: {
  dossier: string
  table: CsvTable
  sources: SourcesFile
}): ChartFigure => {
  const id = `${dossier}/world-map`
  const data: Datum[] = table.rows.map((row) => ({
    iso3: row.iso3,
    country: row.country,
    year: Number(row.year),
    kg: Number(row.kg_per_person_per_year),
  }))
  const byIso = new Map(data.map((row) => [row.iso3, row]))
  const countries = loadCountries()

  const all = resolveSources(sources)
  const sourceIds = [...new Set(table.rows.map((row) => row.source_id))]
  const cited: [string, Source][] = (
    sourceIds.length ? sourceIds : Object.keys(sources.sources)
  )
    .filter((key) => all[key])
    .map((key) => [key, all[key]])

  const nodata = `${dossier}-world-map-nodata`
  const fillOf = (iso3?: string) => {
    const row = iso3 ? byIso.get(iso3) : undefined
    return row ? BAND(bandOf(row.kg)) : `url(#${nodata})`
  }

  const map = Plot.plot({
    document: newDocument(),
    width: 740,
    margin: 2,
    style: { background: "transparent", color: "inherit", overflow: "visible" },
    projection: { type: "equal-earth", domain: { type: "Sphere" } },
    color: { type: "identity" },
    marks: [
      Plot.sphere({ fill: "none", stroke: "var(--line-2)", strokeWidth: 1 }),
      Plot.geo(
        countries.map((country) => ({
          ...country.feature,
          properties: { ...country.feature.properties, iso3: country.iso3 },
        })) as Feature<Geometry, { name: string; iso3?: string }>[],
        {
          fill: (d: Feature<Geometry, { iso3?: string }>) => fillOf(d.properties.iso3),
          stroke: "var(--bg)",
          strokeWidth: 0.6,
          title: (d: Feature<Geometry, { name: string; iso3?: string }>) => {
            const row = d.properties.iso3 ? byIso.get(d.properties.iso3) : undefined
            return row
              ? `${d.properties.name}: ${fmt(row.kg)} kg per person (${row.year})`
              : `${d.properties.name}: No data`
          },
        },
      ),
    ],
  })

  const ranked = [...data].sort((a, b) => b.kg - a.kg)
  const top = ranked.slice(0, 10)
  const bottom = ranked.slice(-10).reverse()
  const hasData = data.length > 0
  const axisMax = Math.max(1, ...data.map((row) => row.kg))

  const years = data.map((row) => row.year)
  const yearText = hasData
    ? Math.min(...years) === Math.max(...years)
      ? String(years[0])
      : `${Math.min(...years)}–${Math.max(...years)}, by country`
    : "not yet loaded"

  const plots = [
    {
      svg: withDefs(
        finishSvg(map as never, {
          label: hasData
            ? `Map of the world shaded in five bands by municipal waste generated per person per year, from ${bottom[0].country} at ${fmt(bottom[0].kg)} kg to ${top[0].country} at ${fmt(top[0].kg)} kg. Countries with no data are hatched. The full list is in the data table.`
            : "Map of the world with every country hatched: the waste figures have not been loaded yet.",
        }),
        hatchDefs(nodata),
      ),
    },
    ...(hasData
      ? [
          {
            title: "Highest ten",
            svg: rankingPlot(top, `The ten countries generating the most waste per person, ${top[0].country} first at ${fmt(top[0].kg)} kg a year.`, id, axisMax),
          },
          {
            title: "Lowest ten",
            svg: rankingPlot(bottom, `The ten countries generating the least waste per person, ${bottom[0].country} lowest at ${fmt(bottom[0].kg)} kg a year.`, id, axisMax),
          },
        ]
      : []),
  ]

  const rows = countries
    .map((country) => {
      const row = country.iso3 ? byIso.get(country.iso3) : undefined
      return [
        country.name,
        country.iso3 ?? "—",
        row ? String(row.year) : "—",
        row ? fmt(row.kg) : "No data",
        row ? BAND_LABELS[bandOf(row.kg) - 1] : "No data",
      ]
    })
    .sort((a, b) => a[0].localeCompare(b[0], "en"))

  return {
    id,
    width: "full",
    headline: hasData
      ? `Waste generated per person runs from ${fmt(bottom[0].kg)} kg a year in ${bottom[0].country} to ${fmt(top[0].kg)} kg in ${top[0].country}.`
      : "Waste generated per person, by country: the figures have not been loaded yet.",
    empty: hasData
      ? undefined
      : "The World Bank figures have not been fetched yet, so every country is shown as No data.",
    plots,
    keys: [
      ...BAND_LABELS.map((label, i) => ({ label, bin: i + 1 })),
      { label: "No data", hatch: true },
    ],
    caption: {
      source: cited.map(([, source]) => ({
        name: `${source.publisher}, ${source.title}`,
        url: source.url,
      })),
      year: yearText,
      unit: "kg per person per year",
    },
    table: {
      columns: ["Country", "ISO3", "Data year", "kg per person per year", "Band"],
      rows,
    },
    csv: { href: `/dossiers/${dossier}/data/waste-per-capita.csv`, filename: "waste-per-capita.csv" },
  }
}

export const worldMap = async (dossier: string) =>
  buildWorldMap({
    dossier,
    table: await readCsv(dossier, "waste-per-capita.csv"),
    sources: await readSources(dossier),
  })
