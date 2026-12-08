import { describe, expect, it } from 'vitest'

import { toLineImportRows } from './lineCsv'

describe('toLineImportRows', () => {
  it('reads the person and manager columns and drops empty rows', () => {
    expect(
      toLineImportRows([
        ['Email', 'Reports to'],
        ['ada@example.com', 'Mo Manager'],
        ['', ''],
        ['Bola Boss', ''],
      ]),
    ).toEqual({
      rows: [
        { person: 'ada@example.com', manager: 'Mo Manager' },
        { person: 'Bola Boss', manager: '' },
      ],
    })
  })

  it('explains a file without the columns it needs', () => {
    expect(toLineImportRows([['Name', 'Team']])).toEqual({
      problem: 'The first row must name a Person column and a Manager column.',
    })
    expect(toLineImportRows([['Person', 'Manager']])).toEqual({
      problem: 'This file has no rows to import.',
    })
  })
})
