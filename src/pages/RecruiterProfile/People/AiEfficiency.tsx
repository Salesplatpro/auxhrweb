import React from 'react'
import useSWR from 'swr'

import { PageHero } from '@/components/layout/PageHero'
import { PagePanel, StatCard, StatGrid } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Spinner } from '@/components/ui/Spinner'
import { AiUseRow } from '@/features/people/efficiencyReportTypes'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { peoplePaths } from '@/features/people/paths'
import {
  aiEfficiencyKey,
  fetchAiEfficiency,
} from '@/features/people/services/efficiencyReportService'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { exportRowsToCsv } from '@/utils/exportRowsToCsv'

const MINUTES_PER_HOUR = 60

const timeLabel = (minutes: number) =>
  minutes >= MINUTES_PER_HOUR
    ? `about ${Math.round((minutes / MINUTES_PER_HOUR) * 10) / 10} h`
    : `about ${minutes} min`

const COLUMNS: ColumnDef<AiUseRow>[] = [
  { key: 'use', header: 'Use', render: (row) => row.label },
  { key: 'used', header: 'Used', render: (row) => row.used },
  {
    key: 'kept',
    header: 'Kept',
    render: (row) =>
      row.kept === null ? 'Not rated' : `${row.kept} ${row.keptLabel}`,
  },
  {
    key: 'saved',
    header: 'Time saved (estimate)',
    render: (row) => timeLabel(row.minutesSaved),
  },
]

/** PMS-60. Hours saved are an estimate from fixed minutes per use, and the page says so. */
export const AiEfficiency = () => {
  const { organizationId } = usePeopleAccess()
  const { data, isLoading, error } = useSWR(
    organizationId ? aiEfficiencyKey(organizationId) : null,
    fetchAiEfficiency,
  )

  const download = () =>
    data &&
    exportRowsToCsv(
      ['Use', 'Used', 'Kept', 'Time saved in minutes (estimate)'],
      data.uses.map((row) => [
        row.label,
        String(row.used),
        row.kept === null ? 'Not rated' : `${row.kept} ${row.keptLabel}`,
        String(row.minutesSaved),
      ]),
      `ai-efficiency-${data.to}.csv`,
    )

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Weekly AI advice', to: peoplePaths.adviceSettings },
          { label: 'AI efficiency' },
        ]}
      />
      <PageHero
        compact
        kicker="People"
        title="AI efficiency report"
        lead={
          data
            ? `The last 90 days, ${formatDateOnly(
                data.from,
              )} to ${formatDateOnly(
                data.to,
              )}. Time saved is an estimate, not a measurement.`
            : 'The last 90 days. Time saved is an estimate, not a measurement.'
        }
      />
      {isLoading ? (
        <Spinner />
      ) : error || !data ? (
        <EmptyState
          title="Couldn't load this report"
          description="Something went wrong on our side. Refresh the page to try again."
        />
      ) : (
        <>
          <StatGrid>
            <StatCard
              label="Hours saved (estimate)"
              value={`about ${data.hoursSaved}`}
            />
            <StatCard
              label="Reports that needed no reminder"
              value={`${data.reportsWithoutReminder.count} of ${data.reportsWithoutReminder.total}`}
            />
            <StatCard
              label="Advice marked helpful"
              value={`${data.adviceHelpful.helpful} of ${data.adviceHelpful.answered}`}
            />
            <StatCard
              label="Advice dismissed"
              value={String(data.adviceDismissed)}
            />
          </StatGrid>
          <PagePanel
            title="Where AI helped"
            hint="Only the AI features this company has used are counted.">
            <DataTable
              columns={COLUMNS}
              data={data.uses}
              getRowKey={(row) => row.key}
              ariaLabel="Where AI helped"
              showRowNumber={false}
              variant="plain"
              stackOnMobile
            />
            <Button variant="outline" onClick={download}>
              Download
            </Button>
          </PagePanel>
          <PagePanel title="Checks that matter">
            <ul>
              <li>AI only advises. It never changes a rating or a record.</li>
              <li>Every AI output names the data it was written from.</li>
            </ul>
          </PagePanel>
        </>
      )}
    </PageShell>
  )
}
