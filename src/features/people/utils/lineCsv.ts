import { LineImportRow } from '../structureTypes'

const PERSON_HEADERS = ['person', 'name', 'full name', 'employee', 'email']
const MANAGER_HEADERS = [
  'manager',
  'reports to',
  'manager name',
  'manager email',
]

const findColumn = (headers: string[], names: string[]) =>
  headers.findIndex((header) => names.includes(header.trim().toLowerCase()))

/**
 * PMS-31: one row per person and their manager. The first row names the columns, and a blank
 * manager puts the person at the top of the chart. Rows with nothing in them are dropped.
 */
export const toLineImportRows = (
  table: string[][],
): { rows: LineImportRow[] } | { problem: string } => {
  const [headers = [], ...body] = table
  const person = findColumn(headers, PERSON_HEADERS)
  const manager = findColumn(headers, MANAGER_HEADERS)
  if (person < 0 || manager < 0) {
    return {
      problem: 'The first row must name a Person column and a Manager column.',
    }
  }
  const rows = body
    .map((cells) => ({
      person: (cells[person] ?? '').trim(),
      manager: (cells[manager] ?? '').trim(),
    }))
    .filter((row) => row.person || row.manager)
  if (rows.length === 0) return { problem: 'This file has no rows to import.' }
  return { rows }
}
