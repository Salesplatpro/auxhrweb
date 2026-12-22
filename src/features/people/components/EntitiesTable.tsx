import React from 'react'

import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Pill } from '@/components/ui/Pill'

import { EntityRow } from '../entityTypes'

const percent = (value: number | null) =>
  value === null ? 'No data' : `${value}%`

export const placeLabel = (row: EntityRow) =>
  [row.country, row.region].filter(Boolean).join(', ') || 'Not set'

export const TOTAL_COLUMNS: ColumnDef<EntityRow>[] = [
  {
    key: 'goals',
    header: 'Goals on track',
    render: (row) => percent(row.totals.goalsOnTrack),
  },
  {
    key: 'reports',
    header: 'Reports on time',
    render: (row) => percent(row.totals.reportsOnTime),
  },
]

/** Entities with counts and averages only. Callers add the columns their role may see. */
export const EntitiesTable: React.FC<{
  rows: EntityRow[]
  showAdmins: boolean
  extra?: ColumnDef<EntityRow>[]
}> = ({ rows, showAdmins, extra = [] }) => {
  const columns: ColumnDef<EntityRow>[] = [
    { key: 'entity', header: 'Entity', render: (row) => row.name },
    { key: 'country', header: 'Country', render: placeLabel },
    { key: 'people', header: 'People', render: (row) => row.people },
    ...(showAdmins
      ? [
          {
            key: 'admins',
            header: 'HR admins',
            render: (row: EntityRow) =>
              row.hrAdmins.length > 0
                ? row.hrAdmins.map((admin) => admin.name).join(', ')
                : 'None',
          },
          {
            key: 'rules',
            header: 'Rules set',
            render: (row: EntityRow) => (
              <Pill
                tone={row.rulesMissing === 0 ? 'success' : 'warning'}
                size="sm">
                {row.rulesMissing === 0
                  ? 'Complete'
                  : `${row.rulesMissing} missing`}
              </Pill>
            ),
          },
        ]
      : []),
    ...TOTAL_COLUMNS,
    ...extra,
  ]
  return (
    <DataTable
      columns={columns}
      data={rows}
      getRowKey={(row) => row.id}
      ariaLabel="Entities"
      showRowNumber={false}
      variant="plain"
      stackOnMobile
    />
  )
}
