import React from 'react'

import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import {
  CapacityForecast as Forecast,
  TeamCapacity,
  TeamForecast,
} from '@/features/people/capacityTypes'
import { useCapacityForecast } from '@/features/people/hooks/useCapacityForecast'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { peoplePaths } from '@/features/people/paths'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { exportRowsToCsv } from '@/utils/exportRowsToCsv'

import styles from './QuarterlyReview.module.scss'

const CAPACITY: Record<
  TeamCapacity,
  { label: string; tone: 'warning' | 'neutral' | 'success' }
> = {
  stretched: { label: 'Stretched', tone: 'warning' },
  balanced: { label: 'Balanced', tone: 'neutral' },
  available: { label: 'Available', tone: 'success' },
}

const COLUMNS: ColumnDef<TeamForecast>[] = [
  { key: 'team', header: 'Team', render: (row) => row.team },
  { key: 'people', header: 'People', render: (row) => row.people },
  {
    key: 'capacity',
    header: 'Capacity',
    render: (row) => (
      <Pill tone={CAPACITY[row.capacity].tone} size="sm">
        {CAPACITY[row.capacity].label}
      </Pill>
    ),
  },
  { key: 'reason', header: 'Main reason', render: (row) => row.reason },
]

const download = (forecast: Forecast) =>
  exportRowsToCsv(
    ['Team', 'People', 'Capacity', 'Main reason'],
    forecast.teams.map((row) => [
      row.team,
      String(row.people),
      CAPACITY[row.capacity].label,
      row.reason,
    ]),
    `capacity-forecast-${forecast.from}.csv`,
  )

export const CapacityForecast = () => {
  const { organizationId } = usePeopleAccess()
  const { forecast, isLoading, hasError } = useCapacityForecast(organizationId)

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Quarterly review', to: peoplePaths.quarterlyReview },
          { label: 'Capacity forecast' },
        ]}
      />
      <PageHero
        compact
        kicker="Quarterly review"
        title="Capacity forecast"
        lead={
          forecast
            ? `The next 8 weeks, from ${formatDateOnly(
                forecast.from,
              )} to ${formatDateOnly(
                forecast.to,
              )}. It never changes a rating or a record.`
            : 'The next 8 weeks. It never changes a rating or a record.'
        }
      />
      {isLoading ? (
        <Spinner />
      ) : hasError || !forecast ? (
        <EmptyState
          title="Couldn't load the forecast"
          description="Something went wrong on our side. Refresh the page to try again."
        />
      ) : (
        <>
          <PagePanel
            title="By team"
            hint="How much room each team has. Stretched means two measures are past their limits, Balanced one.">
            <DataTable
              columns={COLUMNS}
              data={forecast.teams}
              getRowKey={(row) => row.team}
              ariaLabel="Capacity by team"
              showRowNumber={false}
              variant="plain"
              stackOnMobile
            />
            <div className={styles.goalForm}>
              <Button variant="outline" onClick={() => download(forecast)}>
                Download
              </Button>
            </div>
          </PagePanel>
          <PagePanel
            title="What the forecast uses"
            hint="Every forecast shows its inputs, so you can check them.">
            <ul>
              {forecast.inputs.map((input) => (
                <li key={input.key}>
                  <strong>{input.label}</strong>: {input.count}
                  <p>{input.detail}</p>
                </li>
              ))}
            </ul>
          </PagePanel>
        </>
      )}
    </PageShell>
  )
}
