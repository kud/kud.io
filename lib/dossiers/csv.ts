// A small RFC 4180 reader and writer for the dossiers' tidy CSVs. Quoted
// fields may hold commas, doubled quotes and line breaks; nothing else is
// special. Kept free of imports so node --test can run it and the build can
// share it with the validators.

export type CsvTable = { header: string[]; rows: Record<string, string>[] }

export const parseCsv = (text: string): CsvTable => {
  const records: string[][] = []
  let field = ""
  let record: string[] = []
  let quoted = false

  const endField = () => {
    record.push(field)
    field = ""
  }
  const endRecord = () => {
    endField()
    // A blank line is not a record: it would otherwise read as one empty cell.
    if (record.length > 1 || record[0] !== "") records.push(record)
    record = []
  }

  const source = text.replace(/^﻿/, "")
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i]
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') {
        field += '"'
        i += 1
      } else if (char === '"') quoted = false
      else field += char
    } else if (char === '"') quoted = true
    else if (char === ",") endField()
    else if (char === "\n") endRecord()
    else if (char === "\r") {
      if (source[i + 1] === "\n") i += 1
      endRecord()
    } else field += char
  }
  if (field !== "" || record.length > 0) endRecord()

  const [header = [], ...body] = records
  return {
    header,
    rows: body.map((cells) =>
      Object.fromEntries(header.map((name, i) => [name, cells[i] ?? ""])),
    ),
  }
}

const cell = (value: string | number) => {
  const text = String(value)
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

export const toCsv = (
  header: readonly string[],
  rows: readonly Record<string, string | number>[],
) =>
  [
    header.map(cell).join(","),
    ...rows.map((row) => header.map((name) => cell(row[name] ?? "")).join(",")),
  ].join("\n") + "\n"
