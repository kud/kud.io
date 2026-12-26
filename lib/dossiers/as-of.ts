// "Data as of October 2026". A dossier is a frozen snapshot, so the line says
// when the figures were taken. The Notion property may hold a date (2026-10 or
// 2026-10-14) or free text; a date is spelled out, anything else passes through.
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]

export const dataAsOf = (value: string) => {
  const match = /^(\d{4})-(\d{2})(?:-\d{2})?/.exec(value.trim())
  if (!match) return value.trim()
  const month = MONTHS[Number(match[2]) - 1]
  return month ? `${month} ${match[1]}` : value.trim()
}
