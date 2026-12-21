import React, { useState } from 'react'
import { HiOutlineChartBar } from 'react-icons/hi2'
import { Link, useParams } from 'react-router-dom'

import { Alert } from '@/components/feedback/Alert'
import { Select } from '@/components/forms/Select'
import { PageHeaderTitle } from '@/components/layout/PageHeaderTitle'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { MetricCard } from '@/components/ui/MetricCard'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { useLeadershipView } from '@/features/people/hooks/usePerformance'
import { peoplePaths } from '@/features/people/paths'
import { saveLeadershipDigest } from '@/features/people/services/peopleService'
import { LeadershipDepartment } from '@/features/people/types'
import { todayDateOnly } from '@/features/people/utils/formatDate'
import { exportRowsToCsv } from '@/utils/exportRowsToCsv'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './HeadcountCost.module.scss'

const OFF = 'off'
const WEEKDAY_OPTIONS = [
  { value: OFF, label: 'No weekly email' },
  { value: '1', label: 'Every Monday' },
  { value: '2', label: 'Every Tuesday' },
  { value: '3', label: 'Every Wednesday' },
  { value: '4', label: 'Every Thursday' },
  { value: '5', label: 'Every Friday' },
]

const CSV_HEADERS = [
  'Department',
  'People',
  'Reports on time',
  'Goal progress',
  'Heavy workload',
]

const percent = (value: number | null, none: string) =>
  value === null ? none : `${value}%`

const heavyShare = (row: LeadershipDepartment) =>
  `${Math.round((row.heavyWorkload / row.people) * 100)}%`

const quarterLabel = (key: string) => {
  const [year, quarter] = key.split('-')
  return `${quarter} ${year}`
}

const columns: ColumnDef<LeadershipDepartment>[] = [
  {
    key: 'name',
    header: 'Department',
    render: (row) =>
      row.departmentId ? (
        <Link
          to={peoplePaths.leadershipDepartment(row.departmentId)}
          className={styles.department}>
          {row.name}
        </Link>
      ) : (
        <span className={styles.department}>{row.name}</span>
      ),
  },
  { key: 'people', header: 'People', render: (row) => row.people },
  {
    key: 'reportsOnTime',
    header: 'Reports on time',
    render: (row) => percent(row.reportsOnTime, 'Not due'),
  },
  {
    key: 'goalProgress',
    header: 'Goal progress',
    render: (row) => percent(row.goalProgress, 'No goals'),
  },
  { key: 'heavyWorkload', header: 'Heavy workload', render: heavyShare },
]

export const LeadershipView = () => {
  const { departmentId } = useParams<{ departmentId: string }>()
  const { organizationId, capabilities = [] } = usePeopleAccess()
  const { view, isLoading, hasError, mutate } = useLeadershipView(
    organizationId,
    departmentId,
  )
  const [saving, setSaving] = useState(false)

  const downloadCsv = () => {
    if (!view) return
    exportRowsToCsv(
      CSV_HEADERS,
      view.departments.map((row) => [
        row.name,
        String(row.people),
        percent(row.reportsOnTime, 'Not due'),
        percent(row.goalProgress, 'No goals'),
        heavyShare(row),
      ]),
      `performance-by-department-${todayDateOnly()}.csv`,
    )
  }

  const changeDigest = async (value: string) => {
    if (!organizationId || !view) return
    setSaving(true)
    try {
      const { digest } = await saveLeadershipDigest(
        organizationId,
        value === OFF ? null : Number(value),
      )
      await mutate({ ...view, digest }, { revalidate: false })
      notify(
        'success',
        digest ? 'Weekly email scheduled.' : 'Weekly email turned off.',
      )
    } catch (error) {
      notify(
        'error',
        getErrorMessage(error, 'Could not save the weekly email.'),
      )
    } finally {
      setSaving(false)
    }
  }

  const cards = view?.cards
  const department = view?.department ?? null

  return (
    <PageShell wide>
      <PageHeaderTitle
        breadcrumbs={[
          { label: 'Quarterly review', to: peoplePaths.quarterlyReview },
          departmentId
            ? { label: 'Performance by department', to: peoplePaths.leadership }
            : { label: 'Performance by department' },
          ...(department ? [{ label: department.name }] : []),
        ]}
        title={department?.name ?? 'Performance by department'}
        description={
          view
            ? `${quarterLabel(view.quarter)}, week ${view.week} of ${
                view.weeks
              }. Only totals for each department, never one person's report or pay.`
            : undefined
        }
        actions={
          department
            ? capabilities.includes('reports') && (
                <Link to={peoplePaths.weeklyReportsIn(department.id)}>
                  <Button variant="outline">
                    See report status for {department.name}
                  </Button>
                </Link>
              )
            : view && (
                <div className={styles.actions}>
                  <Select
                    name="digest"
                    options={WEEKDAY_OPTIONS}
                    value={view.digest ? String(view.digest.weekday) : OFF}
                    disabled={saving}
                    onChange={(value) => void changeDigest(value)}
                  />
                  {view.departments.length > 0 && (
                    <Button variant="outline" onClick={downloadCsv}>
                      Export
                    </Button>
                  )}
                </div>
              )
        }
      />

      {hasError ? (
        <EmptyState
          title="Couldn't load performance by department"
          description="Something went wrong on our side. Refresh the page to try again."
        />
      ) : (
        <>
          <div className={styles.stats}>
            <MetricCard
              label="Goals on track"
              value={percent(cards?.goalsOnTrack.percent ?? null, 'No goals')}
              hint={
                cards
                  ? `${cards.goalsOnTrack.onTrack} of ${cards.goalsOnTrack.approved} approved goals`
                  : undefined
              }
              delta={cards?.goalsOnTrack.trend}
              deltaFormat="count"
              deltaLabel={
                Math.abs(cards?.goalsOnTrack.trend ?? 0) === 1
                  ? 'point since last month'
                  : 'points since last month'
              }
              loading={isLoading}
            />
            <MetricCard
              label="Reports sent on time"
              value={percent(cards?.reportsOnTime.percent ?? null, 'Not due')}
              hint={
                cards
                  ? `${cards.reportsOnTime.sent} of ${cards.reportsOnTime.expected} this week`
                  : undefined
              }
              loading={isLoading}
            />
            <MetricCard
              label="Goals waiting for approval"
              value={String(cards?.goalsWaiting.count ?? 0)}
              hint={
                cards?.goalsWaiting.oldestDays != null
                  ? `Oldest has waited ${cards.goalsWaiting.oldestDays} ${
                      cards.goalsWaiting.oldestDays === 1 ? 'day' : 'days'
                    }`
                  : 'Nothing waiting'
              }
              loading={isLoading}
            />
            <MetricCard
              label="People with heavy workload"
              value={String(cards?.heavyWorkload.count ?? 0)}
              hint={
                cards?.heavyWorkload.mostIn
                  ? `Mostly in ${cards.heavyWorkload.mostIn}`
                  : "From this week's reports"
              }
              loading={isLoading}
            />
          </div>

          {!departmentId && (
            <PagePanel flush title="Departments">
              <DataTable
                columns={columns}
                data={view?.departments ?? []}
                isLoading={isLoading}
                getRowKey={(row) => row.departmentId ?? row.name}
                ariaLabel="Performance by department"
                showRowNumber={false}
                emptyState={
                  <EmptyState
                    icon={<HiOutlineChartBar />}
                    title="No current staff yet"
                    description="Add employees to see how each department is doing."
                  />
                }
              />
            </PagePanel>
          )}

          {view?.lookFirst && (
            <Alert variant="info" title="What to look at first">
              {view.lookFirst}
            </Alert>
          )}
        </>
      )}
    </PageShell>
  )
}
