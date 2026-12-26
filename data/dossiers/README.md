# Dossiers: data and writing

A dossier is a frozen, dated snapshot: a "Data as of" line, no changelog. The
plan and its decisions live in kud/kud.io#50.

## Where things live

| What                | Where                                                                          |
| ------------------- | ------------------------------------------------------------------------------ |
| The prose           | Notion, in the Blog database, with `Kind = Dossier`                            |
| Its Markdown        | `content/dossiers/<slug>.md`, written by `scripts/sync-notion.js`              |
| The data            | `data/dossiers/<slug>/*.csv`, tidy, one table per file                         |
| Where it came from  | `data/dossiers/<slug>/sources.yml`                                             |
| The charts          | `lib/dossiers/charts/`, drawn at build time to inline SVG with Observable Plot |

An empty `Kind` is a blog post. Only `Dossier` rows leave the blog.

## Notion conventions

- **Data as of**: an optional date or text property, shown as "Data as of
  October 2026". Without it the publication month is used.
- **A chart**: a code block (any language) whose entire text is one line,
  `chart <dossier>/<chart-id>`, for example `chart waste-collection/world-map`.
  Notion has no room for a fence's info string, so the sync rebuilds the fence.
- **An illustration**: the same, with `illustration` for `chart`:
  `illustration <dossier>/<illustration-id>`, for example
  `illustration waste-collection/sack-to-hopper`. It is a clay render of a
  three.js scene (`illustrations/<dossier>/<id>/`), baked to a clip and four
  stills by `npm run render:illustrations` on a developer's machine and committed
  under `public/dossiers/<dossier>/illustrations/<id>/`. A fence with no committed
  render fails the build.
- **A footnote**: type `[^1]` where it is cited and `[^1]: the source` as its own
  paragraph. The sync restores the brackets Notion would otherwise escape, and
  every footnote gathers in a closing "Sources and method" section.

## Charts

| Id               | Data                 | What it shows                                    |
| ---------------- | -------------------- | ------------------------------------------------ |
| `world-map`      | `waste-per-capita.csv` | Waste generated per person, by country, with ranked lists of the highest and lowest ten beside it; a territory too small for the map is marked ◇ |
| `residual-frequency` | `cities.csv`     | Residual collections per week, one bar per published schedule; a label above its bar on a phone |
| `schedule-strip` | `cities.csv`         | A weekly grid per city, one row per waste stream that has data; a stream that is not a weekly pattern is a hatched bar, "in the table" |
| `fleet-matrix`   | `fleet.csv`          | What each city publishes about its fleet (size, electric, main fuel, crew per truck), each cell a value with its year or a hatched "not published". Not a comparison: every cell carries its own scope |
| `left-behind`    | `left-behind.csv`    | How each place leaves the bin: the rule for setting it out, the rule for taking it back, who does it, and what stays on the street. A rule as the place words it, a hatched "not published", or a plain "not applicable"; never ranked |
| `lift-interface` | `lift-interface.csv` | Which places name how their bins are lifted (comb, trunnion, hook, Kinshofer, bar-lock), each with its source id, or a hatched "not published"; a contract specification is marked as one |

A figure is always the same anatomy: a headline stating the finding, the SVG, a
mono caption (source, year, unit), a data table built from the same CSV, and a
download link. Colour never carries meaning alone: the map is a single-hue
lightness ramp in five bands, evenly spaced in L* and each 3:1 against the
ground in both themes (tested in `lib/dossiers/ramp.test.ts`), with a hatch for
"No data"; the schedule strip tells systems apart by shape; and a gap, a range or
a rule that is not a weekly pattern is always a hatch, never an empty space.

`fleet-matrix` picks which `fleet.csv` row answers each cell by the row's exact
`item` text, in `lib/dossiers/charts/fleet-matrix.ts`. A renamed or removed row
fails the build rather than leaving a blank cell.

`residual-frequency`, `schedule-strip`, the world map and `fleet-matrix` are built
by the same pipeline from `cities.csv`, `waste-per-capita.csv` and `fleet.csv`, and
their CSVs stay downloadable; the waste-collection page does not place them.

An illustration is one figure of four steps. Its scene (`scene.ts`) is pure in
time: `update(t)` gives the camera and the anchors, and the render script bakes it
at 30 fps (eight jittered passes a frame) to `clip.mp4` and `clip.webm` (716 x 956,
under 500 KB), four stills each rendered natively at 716 and 1432 px, and a
`manifest.json` (the steps, the captions, the callouts projected onto the stage,
the sources and a hash of everything the render depends on). Words and labels live
in `meta.ts`, which changes no pixel and is not part of the hash.

The page builds the figure from the manifest: the four stills with their SVG
callouts and captions are the figure without JavaScript or with reduced motion;
otherwise the clip plays once when 60 % of the figure is in view, with Pause and
Replay, and the steps, the callouts and the noise strip follow its clock. The
palette is five greys and one accent, the accent for the moving part only, and a
hatch for geometry or a level that is not published. A source id named in a
figure must be a page in `sources.yml`, or the build fails.

To change a figure: edit its scene, run `npm run render:illustrations -- --only
<id>`, and commit the scene and the render together. `npm run render:meta` refreshes
the words and the callout positions without rendering. CI recomputes each hash
(`lib/dossiers/illustrations/manifests.test.ts`) and fails when a committed render
no longer matches its scene; nothing renders on Vercel or in Actions.

## Files in `waste-collection`

| File                      | What it holds                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------------ |
| `waste-per-capita.csv`    | Waste generated per person per year, by country (World Bank, What a Waste 3.0)                         |
| `collection-coverage.csv` | Collection coverage by country, same dataset                                                           |
| `cities.csv`              | Collection schedules by city and stream, as the cities publish them                                     |
| `fleet.csv`               | One row per published fleet figure, or per published gap (`not published`, never an estimate)           |
| `mechanics.csv`           | How bins, bags and containers are lifted, emptied and left: one row per system in a city, plus `(generic)` mechanism rows (standards, manufacturers) |
| `left-behind.csv`         | One row per place: how the bin is set out, taken back, by whom, and what is left on the street. Summarises `mechanics.csv` and cites only pages it cites |
| `lift-interface.csv`      | One row per lift interface a place names, or one "not published" row per place that names none. Summarises `mechanics.csv` and cites only pages it cites |
| `mechanics-notes.md`      | How to read `mechanics.csv`, the gaps that recur, the pages that could not be read, and where sources disagree |
| `sources.yml`             | Downloaded datasets under `sources:` (with sha256); pages read by hand under `pages:` (cited, no hash) |

`cities.csv` keeps what the sources publish: `days` is one pattern, alternatives
joined by `|` (a sector tag such as `N:Wed;Sat` is allowed), or a sentence;
`time_window` is a range, ranges joined by `|`, or a sentence; `frequency_per_week`
is a number, a range (`2-3`), a fraction, or empty (not published); `as_of` is
`YYYY`, `YYYY-MM`, `YYYY-MM-DD` (each with an optional note) or `undated (acc.
YYYY-MM-DD)`; `source_id` may join several ids with `|`, the one separator every
CSV uses for a list in a cell. The one strict rule is the
source: every id must resolve to a source that has been read.

Page ids are unique across a dossier's `sources.yml` and frozen once the dossier is published; a new page takes the next free number, never a reused one.

`mechanics.csv` has 14 columns (`city, system, container, container_volume_l,
lift_interface, vehicle_body, loading_method, crew, compaction, bin_left_how,
manufacturer_model, source_id, as_of, note`) and no empty cell: what the
sources do not say is written `not published` (or `n/a` where a column does not
apply), never estimated. `source_id` joins page ids with `|`; `as_of` joins the
date each page states, in the same order, or is one date for all. A page whose licence restricts reproduction is cited, never
reproduced. The test also counts the raw fields of every record, because
`parseCsv` pads a short row and drops a long one's extra cells, so a stray
unquoted comma would otherwise move a cell without any error.

## Adding data

1. Add or update the source in `sources.yml` (publisher, URL, indicator, licence).
2. Fetch it by hand: `node scripts/fetch-dataset.js <dossier> <source-id>`. It
   writes the raw download, the tidy CSV, and the retrieval date and sha256.
3. For a hand-researched table such as `cities.csv`, add rows and record the
   source with `status: retrieved`, a retrieval date and the hash of what was read.
4. `npm test` must pass: every row needs a `source_id` whose source has been
   retrieved, ISO3 codes must be real, and values must be in range.

`cities.csv` columns: `city, country_iso3, stream, system, days, time_window,
frequency_per_week, source_id, as_of`. `stream` is one of `residual`, `recycling`,
`food`, `glass`, `bulky`. `system` is one of `kerbside_bin`, `kerbside_bag`,
`drop_off`, `underground`, `pneumatic`, `door_to_door`, `informal`. `days` uses
`Mon;Tue;...;Sun`. `time_window` is `HH:MM-HH:MM` or empty.

## Notes on the fetch script

`scripts/fetch-dataset.js` targets the World Bank Indicators API. It has not been
run against the live API. The first dataset (`waste-per-capita.csv`) was built
from the published What a Waste 3.0 spreadsheet instead, so the script is kept
for a future API-backed dataset and is unused for now.
