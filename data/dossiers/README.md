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

## Files in `waste-collection`

| File                      | What it holds                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------------ |
| `waste-per-capita.csv`    | Waste generated per person per year, by country (World Bank, What a Waste 3.0)                         |
| `collection-coverage.csv` | Collection coverage by country, same dataset                                                           |
| `cities.csv`              | Collection schedules by city and stream, as the cities publish them                                     |
| `fleet.csv`               | One row per published fleet figure, or per published gap (`not published`, never an estimate)           |
| `mechanics.csv`           | How bins, bags and containers are lifted, emptied and left: one row per system in a city, plus `(generic)` mechanism rows (standards, manufacturers) |
| `mechanics-notes.md`      | How to read `mechanics.csv`, the gaps that recur, the pages that could not be read, and where sources disagree |
| `sources.yml`             | Downloaded datasets under `sources:` (with sha256); pages read by hand under `pages:` (cited, no hash); the pages `mechanics.csv` cites under `mechanics:` (cited, no hash, own ids) |

`cities.csv` keeps what the sources publish: `days` is one pattern, alternatives
joined by `|` (a sector tag such as `N:Wed;Sat` is allowed), or a sentence;
`time_window` is a range, ranges joined by `|`, or a sentence; `frequency_per_week`
is a number, a range (`2-3`), a fraction, or empty (not published); `as_of` is
`YYYY`, `YYYY-MM`, `YYYY-MM-DD` (each with an optional note) or `undated (acc.
YYYY-MM-DD)`; `source_id` may join several ids with `;`. The one strict rule is the
source: every id must resolve to a source that has been read.

`mechanics.csv` has 14 columns (`city, system, container, container_volume_l,
lift_interface, vehicle_body, loading_method, crew, compaction, bin_left_how,
manufacturer_model, source_id, as_of, note`) and no empty cell: what the
sources do not say is written `not published` (or `n/a` where a column does not
apply), never estimated. `source_id` joins page ids with `|`; `as_of` joins the
date each page states, in the same order, or is one date for all. **Its ids live
in their own list.** `PAR-`, `LON-`, `TPE-`, `BCN-`, `STO-`, `AMS-`, `NYC-` and
`SAO-` were numbered separately from the ones under `pages:`, so `PAR-04` names
one page for `cities.csv` and another for `mechanics.csv`; `mechanics.csv`
resolves against `mechanics:` only (`validateMechanics`), and `STD-` ids exist
only there. A page whose licence restricts reproduction is cited, never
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
