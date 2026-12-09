import React, { useState } from 'react'

import { Alert } from '@/components/feedback/Alert'
import { PagePanel, StatCard, StatGrid } from '@/components/layout/PagePanel'
import { Avatar } from '@/components/ui/Avatar'
import { ColumnDef, DataTable } from '@/components/ui/DataTable/DataTable'
import { Pill } from '@/components/ui/Pill'
import { SegmentedControl } from '@/components/ui/SegmentedControl/SegmentedControl'
import { Spinner } from '@/components/ui/Spinner'
import { useTeamRollup } from '@/features/people/hooks/useReports'
import { TeamRow } from '@/features/people/reportTypes'
import {
  dueLabel,
  REPORT_STATUS,
  sentAtLabel,
  weekRange,
  WORKLOAD_LABELS,
} from '@/features/people/utils/reportLabels'

import styles from './Report.module.scss'

type Range = 'this' | 'last' | 'four'

const RANGES = [
  { value: 'this', label: 'This week' },
  { value: 'last', label: 'Last week' },
  { value: 'four', label: 'Last 4 weeks' },
]

const shiftWeek = (weekStart: string, days: number) => {
  const date = new Date(`${weekStart}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

const nameParts = (fullName: string) => {
  const [firstName = '', lastName = ''] = fullName.trim().split(/\s+/)
  return { firstName, lastName }
}

const namesOr = (names: string[], none: string) =>
  names.length === 0 ? none : names.join(', ')

/** PMS-12: how the manager's direct reports did this week, last week or over 4 weeks. */
export const TeamRollup: React.FC<{
  managerStaffId: string
  onOpen: (staffId: string) => void
}> = ({ managerStaffId, onOpen }) => {
  const [range, setRange] = useState<Range>('this')
  const [thisWeek, setThisWeek] = useState<string | null>(null)
  const week =
    range === 'last' && thisWeek ? shiftWeek(thisWeek, -7) : undefined
  const weeks = range === 'four' ? 4 : 1
  const { rollup, isLoading, hasError } = useTeamRollup(
    managerStaffId,
    week,
    weeks,
  )

  if (rollup && range === 'this' && thisWeek !== rollup.weekStart) {
    setThisWeek(rollup.weekStart)
  }
  if (isLoading && !rollup) return <Spinner />
  if (hasError || !rollup || rollup.rows.length === 0) return null

  const { stats } = rollup
  const missing = stats.total - stats.sent
  const firstWeek = shiftWeek(rollup.weekStart, -7 * (rollup.weeks - 1))

  const columns: ColumnDef<TeamRow>[] = [
    {
      key: 'person',
      header: 'Person',
      render: (row) => (
        <button
          type="button"
          className={styles.person}
          onClick={() => onOpen(row.staffId)}>
          <Avatar {...nameParts(row.fullName)} size="sm" />
          <span>
            <strong>{row.fullName}</strong>
            <span className={styles.muted}>{row.jobTitle}</span>
            {row.dottedManagerName && (
              <span className={styles.muted}>
                Dotted line to {row.dottedManagerName}
              </span>
            )}
          </span>
        </button>
      ),
    },
    {
      key: 'report',
      header: 'Report',
      render: (row) => (
        <span className={styles.cell}>
          <Pill tone={REPORT_STATUS[row.status].tone} size="sm">
            {REPORT_STATUS[row.status].label}
          </Pill>
          <span className={styles.muted}>
            {row.submittedAt
              ? sentAtLabel(row.submittedAt)
              : row.status === 'no_report'
              ? 'Marked as no report'
              : 'Not submitted'}
          </span>
          {rollup.weeks > 1 && (
            <span className={styles.muted}>
              {row.sentWeeks} of {rollup.weeks} weeks sent
            </span>
          )}
        </span>
      ),
    },
    {
      key: 'progress',
      header: 'Goal progress',
      render: (row) =>
        row.goalProgress === null ? 'No goals' : `${row.goalProgress}%`,
    },
    {
      key: 'workload',
      header: 'Workload',
      render: (row) =>
        row.workload ? WORKLOAD_LABELS[row.workload] : 'No answer',
    },
    {
      key: 'blocker',
      header: 'Blocker',
      render: (row) =>
        !row.reportId ? 'No answer' : row.blocker?.trim() || 'None',
    },
  ]

  return (
    <PagePanel
      title="Team report"
      hint={`${weekRange(firstWeek, rollup.weekEnd)}, ${
        stats.total
      } direct report${stats.total === 1 ? '' : 's'}`}
      action={
        <SegmentedControl
          label="Weeks to show"
          options={RANGES}
          value={[range]}
          onChange={([value]) => value && setRange(value as Range)}
        />
      }>
      <div className={styles.stack}>
        <Alert variant="info">
          Reports are due on {dueLabel(rollup.dueWeekday, rollup.cutoffTime)}.
        </Alert>
        <StatGrid>
          <StatCard
            label="Sent"
            value={`${stats.sent} of ${stats.total}`}
            caption={
              missing === 0 ? 'Everyone has sent' : `${missing} still missing`
            }
          />
          <StatCard
            label="Sent late"
            value={String(stats.late.length)}
            caption={namesOr(stats.late, 'No one')}
          />
          <StatCard
            label="Average goal progress"
            value={
              stats.averageProgress === null
                ? 'No goals'
                : `${stats.averageProgress}%`
            }
            caption={`Across ${stats.total} direct report${
              stats.total === 1 ? '' : 's'
            }`}
          />
          <StatCard
            label="Heavy workload"
            value={String(stats.heavy.length)}
            caption={
              stats.heavy.length === 0
                ? 'No one'
                : `${stats.heavy.join(', ')}. Needs a check-in.`
            }
          />
        </StatGrid>
        <div>
          <h3 className={styles.heading}>Direct reports</h3>
          <p className={styles.muted}>
            Select a name to see goals and reports.
          </p>
        </div>
        <DataTable
          ariaLabel="Direct reports"
          variant="plain"
          columns={columns}
          data={rollup.rows}
          getRowKey={(row) => row.staffId}
        />
      </div>
    </PagePanel>
  )
}
