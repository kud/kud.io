# Notes on mechanics.csv

How bins, bags and containers are lifted, emptied and left, in eight cities
(Paris, London, Taipei, Barcelona, Stockholm, Amsterdam, New York, São Paulo)
and in the standards and manufacturer pages that apply to any city. 140 rows,
310 cited pages, all read on 2026-12-04. These notes say how to read the file
and what it cannot say. They are provenance, not prose for the article.

## How to read a row

- **"not published"** means the cited pages do not say. It is never filled with
  an estimate. **"n/a"** means the column does not apply to that row.
- **"inference:"** in a note marks a reading of the pages, not a statement in
  them. Quotes are short originals with a gloss.
- **"undated (acc. 2026-12-04)"** is a page that shows no date of its own, read
  that day. A single date in `as_of` stands for every source in the row.
- Rows with city **"(generic)"** describe a mechanism, not a city's fleet: a
  standard's scope, or a manufacturer's published figures. A Paris row marked
  "generic, NOT stated as used in Paris" is a reference mechanism and is not
  evidence of what Paris runs.
- Manufacturer figures are the manufacturer's claims. A standard's full text is
  paywalled: only catalogue scope lines, contents pages and aggregator pages
  were read, so no lug, comb or trunnion dimension table is given anywhere.
- The ids (`PAR-`, `LON-`, `STO-` and so on) are numbered for this file alone.
  They resolve against the `mechanics:` list in `sources.yml`, never against
  `pages:`, where the same prefixes name other pages.
- Pages whose licence restricts reproduction (the VConsyst drawings AMS-03 to
  AMS-05, and the paywalled standards LON-30 to LON-33) are cited, never
  reproduced.

## Where a city source names the lift interface

Everything not listed here is "not published" in the file.

- Stockholm: crane-emptied containers, one- or two-hook systems (STO-01).
- Amsterdam: Kinshofer on most underground containers, with one-hook and
  Ecopers variants being replaced (AMS-01).
- New York: trunnion lifting to EN 12574 for the Empire Bin (NYC-15); ANSI
  Z245.60 Type B with a bar-lock lifter for the official bin (NYC-22).
- São Paulo: a 2007 contract specification only, "EN-DIN 840-1-6, ANSI Z245"
  (SAO-09). It is a specification, not proof of what is in service.
- Barcelona: the vertical hook of the bilateral container and the free-height
  rules (BCN-13, 2013).
- Paris, Taipei and the London operators: no city or operator page names comb,
  trunnion or EN 840. The EN 840 scopes come from standards catalogues: comb
  for two-wheel bins up to 400 L, trunnion and/or comb for four-wheel bins up to
  1,300 L, and up to 1,700 L in part 4.

## Gaps that recur

- **Crew.** Stated as a number only for São Paulo (one driver and three
  collectors), Amsterdam's underground containers (driver alone, 2018),
  Barcelona (one operator in the cab, 2008) and New York's Empire Bin (an
  operator and a spotter). Not published for Paris, Westminster, Ealing or
  Stockholm.
- **Body volume and compaction ratio** of the cities' own fleets: contract
  minima (São Paulo, 2007), ranges (Paris contractors 7 to 22 m³ in 2017;
  Taipei 8 to 26 m³) and procurement titles (New York, 25 cubic yards).
- **Body maker.** Named officially for Ealing (FAUN Zoeller Variopress),
  Westminster (Dennis Eagle eCollect), Paris (maintenance lots for FAUN, SEMAT
  and TERBERG) and Sepur's 13e trucks. New York's side-loader and electric
  trucks are named in trade press only.
- **Time per lift.** New York's Empire Bin (about one minute), São Paulo (60
  seconds per mechanised point), Amsterdam (about five minutes per underground
  emptying) and manufacturer catalogue cycles.
- **Injury data** tied to the mechanism is city-specific only for New York.
  Elsewhere it is national or sector-wide (HSE, Cnam via Cramif, TYA, MOENV).

## Pages that could not be read

None was worked around, and nothing in the file rests on them: the amsterdam.nl
pages (blocked to automated access); TfL's Direct Vision Standard pages; the
Barcelona municipal repository and the 2022 to 2030 contract specification;
Taiwan's Control Yuan report 108財調0010; the TED notices for Stockholm; and
Westminster's find-tender notices.

HTML pages from nyc.gov and prefeitura.sp.gov.br were read through a summarising
page reader, so short quotes from them are fragments worth checking against the
live page. PDFs were read in full; the São Paulo concession scans were read by
text recognition with key pages checked by eye.

## Where sources disagree

- Paris: the largest bin is 660 L on one page and 750 L on another; glass
  columns number 1,017, 947 or 804 depending on the document and its date;
  the regulation of 2025-03-07 still describes pneumatic collection that the
  city's letter of 2024-03-25 says ended on 2024-05-19.
- Westminster's electric fleet: 38 collection trucks (APSE slides, LON-14),
  45 ordered (trade press, LON-40), 54 vehicles at the depot including street
  cleansing (LON-15).
- São Paulo's fleet: about 842 vehicles (SAO-03), over 500 (SAO-04), 454
  trucks in April 2020 (SAO-27), 678 residential and hospital vehicles in 2023
  (SAO-23). The scopes and dates differ and cannot be reconciled from the pages.
- New York: four cubic yards is "28 large bags" in 2024 (NYC-14) and "about 45
  bags" in 2026 (NYC-12).
- Barcelona: the rubbish bag is 30 L in the 2022 decree and 35 L in the 2021
  presentation (BCN-15, BCN-18).
- Step-riding: EN 1501-1 allows rear platforms and GB guidance bans them
  (LON-02). The 25 or 30 km/h forward limit comes from two manufacturers'
  summaries, which tie the figure to the step position without saying which
  (STD-15, STD-16); the clause text was not read.
- Rotopress is a FAUN product (STD-23), not Terberg's.
