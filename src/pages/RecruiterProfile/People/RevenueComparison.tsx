import React, { useState } from 'react'

import { Alert } from '@/components/feedback/Alert'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel, StatCard, StatGrid } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { useRevenueComparison } from '@/features/people/hooks/useRevenueComparison'
import { peoplePaths } from '@/features/people/paths'
import {
  ComparisonStatus,
  DepartmentComparison,
  RevenueComparison as Comparison,
} from '@/features/people/revenueTypes'
import { requestRevenueRecommendations } from '@/features/people/services/revenueService'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { formatMoney } from '@/features/people/utils/formatMoney'
import {
  currentQuarter,
  nearbyQuarters,
} from '@/features/people/utils/quarters'
import { exportRowsToCsv } from '@/utils/exportRowsToCsv'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import { GoalForm } from './QuarterlyReview'
import styles from './QuarterlyReview.module.scss'

const STATUS: Record<
  ComparisonStatus,
  { label: string; tone: 'success' | 'neutral' | 'warning' }
> = {
  ahead: { label: 'Ahead', tone: 'success' },
  on_track: { label: 'On track', tone: 'neutral' },
  behind: { label: 'Behind', tone: 'warning' },
}

const points = (gap: number | null) => {
  if (gap === null) return 'Too few people to show'
  if (gap === 0) return 'In line with revenue'
  return `${Math.abs(gap)} points ${gap > 0 ? 'ahead' : 'behind'}`
}

const percent = (value: number | null) => (value === null ? '—' : `${value}%`)

const COLUMNS: ColumnDef<DepartmentComparison>[] = [
  { key: 'department', header: 'Department', render: (row) => row.department },
  {
    key: 'attainment',
    header: 'KPI attainment',
    render: (row) => percent(row.attainment),
  },
  {
    key: 'gap',
    header: 'Against revenue',
    render: (row) => points(row.gap),
  },
  {
    key: 'status',
    header: 'Status',
    render: (row) =>
      row.status ? (
        <Pill tone={STATUS[row.status].tone} size="sm">
          {STATUS[row.status].label}
        </Pill>
      ) : (
        '—'
      ),
  },
]

const download = (data: Extract<Comparison, { available: true }>) =>
  exportRowsToCsv(
    ['Department', 'KPI attainment %', 'Points against revenue', 'Status'],
    data.departments.map((row) => [
      row.department,
      row.attainment === null ? '' : String(row.attainment),
      row.gap === null ? '' : String(row.gap),
      row.status ? STATUS[row.status].label : '',
    ]),
    `revenue-comparison-${data.quarter}.csv`,
  )

export const RevenueComparison = () => {
  const { organizationId } = usePeopleAccess()
  const [quarter, setQuarter] = useState(() => currentQuarter())
  const { key, comparison, isLoading, hasError, mutate } = useRevenueComparison(
    organizationId,
    quarter,
  )
  const [editing, setEditing] = useState(false)
  const [isWriting, setIsWriting] = useState(false)

  const writeAdvice = async () => {
    if (!organizationId) return
    setIsWriting(true)
    try {
      await requestRevenueRecommendations(organizationId, quarter)
      await mutate()
    } catch (error) {
      notify(
        'error',
        getErrorMessage(error, 'Could not write the recommendations.'),
      )
    } finally {
      setIsWriting(false)
    }
  }

  const form = (saved: Extract<Comparison, { available: true }> | null) =>
    organizationId && key ? (
      <GoalForm<Comparison>
        key={`${quarter}-${saved?.suppliedAt ?? 'none'}`}
        organizationId={organizationId}
        quarter={quarter}
        goal={
          saved
            ? {
                quarter: saved.quarter,
                currency: saved.currency,
                revenueGoal: saved.revenueGoal,
                revenueSoFar: saved.revenueSoFar,
                version: saved.version,
                updatedByName: saved.suppliedByName,
                updatedAt: saved.suppliedAt,
              }
            : null
        }
        cacheKey={key}
      />
    ) : null

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Quarterly review', to: peoplePaths.quarterlyReview },
          { label: 'Revenue comparison' },
        ]}
      />
      <PageHero
        compact
        kicker="Quarterly review"
        title="Quarterly revenue comparison"
        lead={`${quarter}: how KPI attainment compares with the revenue reached.`}
      />
      <label className={styles.field}>
        <span>Quarter</span>
        <select
          value={quarter}
          onChange={(event) => {
            setQuarter(event.target.value)
            setEditing(false)
          }}>
          {nearbyQuarters(quarter).map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </label>

      {isLoading ? (
        <Spinner />
      ) : hasError || !comparison || !organizationId ? (
        <EmptyState
          title="Couldn't load the comparison"
          description="Something went wrong on our side. Refresh the page to try again."
        />
      ) : !comparison.available ? (
        <PagePanel
          title="The comparison is not available yet"
          hint="It needs a revenue figure from HR or finance. Enter the quarter's goal and the revenue so far.">
          {form(null)}
        </PagePanel>
      ) : (
        <>
          <StatGrid>
            <StatCard
              label="Revenue so far"
              value={`${comparison.revenuePercent}%`}
              caption={`${formatMoney(
                comparison.currency,
                comparison.revenueSoFar,
              )} of ${formatMoney(
                comparison.currency,
                comparison.revenueGoal,
              )}, supplied by ${comparison.suppliedByName} on ${formatDateOnly(
                comparison.suppliedAt,
              )}`}
            />
            <StatCard
              label="KPI attainment"
              value={percent(comparison.attainment)}
              caption="Average across the company"
            />
            <StatCard
              label="Gap"
              value={
                comparison.gap === null
                  ? '—'
                  : `${Math.abs(comparison.gap)} points`
              }
              caption={
                comparison.gap === null
                  ? undefined
                  : comparison.gap >= 0
                  ? 'KPIs are ahead of revenue'
                  : 'KPIs are behind revenue'
              }
            />
          </StatGrid>

          <PagePanel
            title="By department"
            hint="Attainment against the same share of the revenue goal. Ahead or Behind means 5 points or more.">
            <DataTable
              columns={COLUMNS}
              data={comparison.departments}
              getRowKey={(row) => row.department}
              ariaLabel="Departments compared with revenue"
              showRowNumber={false}
              variant="plain"
              stackOnMobile
            />
            <div className={styles.goalForm}>
              <Button variant="outline" onClick={() => download(comparison)}>
                Download
              </Button>
              <Button variant="outline" onClick={() => setEditing(!editing)}>
                {editing ? 'Close' : 'Change the revenue figure'}
              </Button>
            </div>
            {editing && form(comparison)}
          </PagePanel>

          <PagePanel
            title="Recommendations"
            hint="Written by AI as advice only. HR decides what to do.">
            {comparison.recommendations ? (
              <>
                {!comparison.recommendations.current && (
                  <Alert variant="info">
                    The figures have changed since this was written.
                  </Alert>
                )}
                <ul>
                  {comparison.recommendations.items.map((item) => (
                    <li key={item.title}>
                      <strong>{item.title}</strong>
                      <p>{item.detail}</p>
                      <Pill tone="neutral" size="sm">
                        AI advice
                      </Pill>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p>No recommendations yet.</p>
            )}
            <Button
              variant="outline"
              loading={isWriting}
              disabled={comparison.recommendations?.current}
              onClick={() => void writeAdvice()}>
              {comparison.recommendations
                ? 'Write new recommendations'
                : 'Write recommendations'}
            </Button>
          </PagePanel>
        </>
      )}
    </PageShell>
  )
}
