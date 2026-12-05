// Turns the World Bank Indicators API (v2) payload into the dossier's tidy
// rows. The payload is a JSON array per page, [meta, records]; each record is
// { indicator, country: { id, value }, countryiso3code, date, value }.
//
// Written against the documented shape and unit-tested on a synthetic payload.
// It has not been run against the live API: the sandbox that wrote it could not
// reach api.worldbank.org (egress policy, 403).

// The latest non-null value for each country, with the year it belongs to. A
// country keeps its own most recent year, which is why the table shows a data
// year per row. `isCountry` drops the API's aggregates (WLD, EUU, income groups).
export const latestPerCountry = (pages, isCountry) => {
  const best = new Map()
  for (const page of pages) {
    for (const record of page[1] ?? []) {
      const iso3 = record.countryiso3code
      if (!iso3 || !isCountry(iso3) || record.value === null || record.value === undefined) continue
      const year = Number(record.date)
      const kept = best.get(iso3)
      if (!kept || year > kept.year)
        best.set(iso3, {
          iso3,
          country: record.country?.value ?? iso3,
          year,
          kg: Number(record.value),
        })
    }
  }
  return [...best.values()].sort((a, b) => a.iso3.localeCompare(b.iso3))
}

export const toWorldRows = (latest, sourceId) =>
  latest.map((row) => ({
    iso3: row.iso3,
    country: row.country,
    year: String(row.year),
    kg_per_person_per_year: String(Math.round(row.kg * 10) / 10),
    source_id: sourceId,
  }))
