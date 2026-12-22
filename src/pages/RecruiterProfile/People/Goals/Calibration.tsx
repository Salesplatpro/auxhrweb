import React, { useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { Select } from '@/components/forms/Select'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel, StatCard, StatGrid } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import {
  CalibrationManager,
  CalibrationView,
} from '@/features/people/calibrationTypes'
import {
  useCalibration,
  useRatingChanges,
} from '@/features/people/hooks/useCalibration'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { peoplePaths } from '@/features/people/paths'
import {
  calibrationBase,
  lockRatings,
} from '@/features/people/services/calibrationService'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import { ChangeRatingDialog } from './ChangeRatingDialog'
import styles from './ReviewSetup.module.scss'

const ALL = ''

const percent = (value: number | null) => (value === null ? '—' : `${value}%`)

const spreadColumns: ColumnDef<CalibrationView['distribution'][number]>[] = [
  {
    key: 'level',
    header: 'Rating',
    render: (row) => `${row.level}, ${row.name}`,
  },
  { key: 'share', header: 'Share', render: (row) => `${row.percent}%` },
  { key: 'guide', header: 'Guide', render: (row) => `${row.guide}%` },
]

export const Calibration = () => {
  const { cycleId } = useParams<{ cycleId: string }>()
  const { organizationId } = usePeopleAccess()
  const base =
    organizationId && cycleId ? calibrationBase(organizationId, cycleId) : null
  const [departmentId, setDepartmentId] = useState(ALL)
  const [compareWith, setCompareWith] = useState(ALL)
  const { view, error, mutate } = useCalibration(
    base,
    departmentId || null,
    compareWith || null,
  )
  const [changing, setChanging] = useState<CalibrationManager | null>(null)
  const [confirmingLock, setConfirmingLock] = useState(false)
  const [isLocking, setIsLocking] = useState(false)
  const history = useRatingChanges(base, !!view && view.changes > 0)

  const lock = async () => {
    if (!base) return
    setIsLocking(true)
    try {
      await lockRatings(base)
      notify('success', 'Ratings locked.')
      setConfirmingLock(false)
      await mutate()
    } catch (err) {
      notify('error', getErrorMessage(err, 'Could not lock the ratings.'))
    } finally {
      setIsLocking(false)
    }
  }

  const managerColumns: ColumnDef<CalibrationManager>[] = [
    { key: 'name', header: 'Manager', render: (row) => row.name },
    { key: 'people', header: 'Team', render: (row) => row.people },
    { key: 'average', header: 'Average', render: (row) => row.average },
    {
      key: 'top',
      header: 'Rated 5 or 4',
      render: (row) => percent(row.topShare),
    },
    { key: 'note', header: 'What stands out', render: (row) => row.note },
    {
      key: 'action',
      header: '',
      render: (row) =>
        row.flagged ? (
          <Pill tone="warning" size="sm">
            Review
          </Pill>
        ) : (
          <Pill tone="success" size="sm">
            Fine
          </Pill>
        ),
    },
    {
      key: 'change',
      header: '',
      render: (row) =>
        view?.canChange ? (
          <Button size="sm" variant="outline" onClick={() => setChanging(row)}>
            Change a rating
          </Button>
        ) : null,
    },
  ]

  const departmentOptions = [
    { value: ALL, label: 'All departments' },
    ...(view?.departments.map((department) => ({
      value: department.id,
      label: department.name,
    })) ?? []),
  ]

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Goal cycles', to: peoplePaths.goalCycles },
          {
            label: 'Quarterly review',
            to: cycleId ? peoplePaths.goalCycleReview(cycleId) : undefined,
          },
          { label: 'Calibration' },
        ]}
      />
      <PageHero
        compact
        kicker="Calibration"
        title={view ? `Calibration, ${view.scope.name}` : 'Calibration'}
        lead="Compare ratings across teams before you release the reviews. Every change keeps its reason."
      />
      {error ? (
        <EmptyState
          title="Couldn't load calibration"
          description={getErrorMessage(error, 'Refresh the page to try again.')}
        />
      ) : !view ? (
        <Spinner />
      ) : (
        <div className={styles.stack}>
          <div className={styles.grid}>
            <Select
              label="Department"
              name="calibrationDepartment"
              value={departmentId}
              options={departmentOptions}
              onChange={setDepartmentId}
            />
            <Select
              label="Compare with"
              name="calibrationCompare"
              value={compareWith}
              options={departmentOptions.map((option) =>
                option.value === ALL
                  ? { value: ALL, label: 'No comparison' }
                  : option,
              )}
              onChange={setCompareWith}
            />
          </div>

          <StatGrid>
            <StatCard
              label="People rated"
              value={`${view.rated} of ${view.expected}`}
              caption={
                view.missing > 0
                  ? `${view.missing} reviews still missing`
                  : 'Every review is in'
              }
            />
            <StatCard
              label="Average rating"
              value={view.average ?? '—'}
              caption={`Company average ${view.companyAverage ?? '—'}`}
            />
            <StatCard
              label="Rated 5 or 4"
              value={percent(view.topShare)}
              caption={`Company ${percent(view.companyTopShare)}`}
            />
            <StatCard
              label="Changes made here"
              value={view.changes}
              caption="Each one has a reason record"
            />
          </StatGrid>

          {view.comparison && (
            <PagePanel title={`Compared with ${view.comparison.name}`}>
              <StatGrid>
                <StatCard label="People rated" value={view.comparison.rated} />
                <StatCard
                  label="Average rating"
                  value={view.comparison.average ?? '—'}
                />
              </StatGrid>
            </PagePanel>
          )}

          <PagePanel
            title="How ratings are spread"
            hint="Compared with the guide each level should hold. The guide is advice only.">
            <DataTable
              columns={spreadColumns}
              data={view.distribution}
              getRowKey={(row) => String(row.level)}
              ariaLabel="How ratings are spread"
              showRowNumber={false}
              variant="plain"
              stackOnMobile
            />
          </PagePanel>

          <PagePanel
            title="Ratings to look at"
            hint="A team is flagged when at least 5 people are rated and its average is 0.5 or more from the comparison average.">
            {view.managers.length === 0 ? (
              <p className={styles.muted}>No ratings in this view yet.</p>
            ) : (
              <DataTable
                columns={managerColumns}
                data={view.managers}
                getRowKey={(row) => row.managerId ?? 'none'}
                ariaLabel="Managers and their team ratings"
                showRowNumber={false}
                variant="plain"
                stackOnMobile
              />
            )}
          </PagePanel>

          {view.changes > 0 && (
            <PagePanel title="Changes made">
              {history.isLoading ? (
                <Spinner />
              ) : (
                <ul className={styles.list}>
                  {history.changes.map((change) => (
                    <li key={change.id}>
                      <strong>{change.fullName}</strong>
                      <span>
                        {change.oldRating} to {change.newRating}, by{' '}
                        {change.changedByName} on{' '}
                        {formatDateOnly(change.createdAt)}
                      </span>
                      <span className={styles.muted}>{change.reason}</span>
                    </li>
                  ))}
                </ul>
              )}
            </PagePanel>
          )}

          <div className={styles.actions}>
            {cycleId && (
              <Link to={peoplePaths.goalCycleReview(cycleId)}>
                Back to the review
              </Link>
            )}
            {view.locked ? (
              <Pill tone="neutral" size="sm">
                Locked by {view.lockedByName}
              </Pill>
            ) : view.canChange ? (
              <Button onClick={() => setConfirmingLock(true)}>
                Lock ratings
              </Button>
            ) : (
              <p className={styles.muted}>
                Ratings can change only while the review is open.
              </p>
            )}
          </div>
        </div>
      )}

      {changing && base && view && (
        <ChangeRatingDialog
          base={base}
          manager={changing}
          levels={view.distribution}
          onCancel={() => setChanging(null)}
          onDone={() => {
            setChanging(null)
            void mutate()
          }}
        />
      )}
      <ConfirmDialog
        open={confirmingLock}
        title="Lock the ratings?"
        description="No rating can change after this. You can still release the reviews."
        confirmLabel="Lock ratings"
        isConfirming={isLocking}
        onConfirm={() => void lock()}
        onCancel={() => setConfirmingLock(false)}
      />
    </PageShell>
  )
}
