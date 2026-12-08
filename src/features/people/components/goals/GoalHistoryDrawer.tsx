import React from 'react'

import { Button, EmptyState } from '@/components/ui'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Drawer } from '@/components/ui/Drawer/Drawer'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'

import { GoalHistory } from '../../goalTypes'
import { useGoalHistory } from '../../hooks/useGoals'
import { formatDateOnly } from '../../utils/formatDate'
import { FRAMEWORKS, goalStatusPill } from '../../utils/goalFrameworks'
import styles from './Goals.module.scss'

type Update = GoalHistory['updates'][number]
type Change = GoalHistory['changes'][number]

const day = (value: string) =>
  `${new Date(value).toLocaleDateString('en-GB', {
    weekday: 'short',
  })} ${formatDateOnly(value)}`

const updateColumns: ColumnDef<Update>[] = [
  { key: 'date', header: 'Date', render: (row) => day(row.createdAt) },
  { key: 'who', header: 'Who', render: (row) => row.authorName ?? 'Unknown' },
  {
    key: 'change',
    header: 'Change',
    render: (row) =>
      `${row.keyResult ?? 'Value'} ${row.from ?? 'not set'} to ${
        row.to ?? 'not set'
      }`,
  },
  { key: 'note', header: 'Note', render: (row) => row.note ?? '' },
]

const changeColumns: ColumnDef<Change>[] = [
  { key: 'date', header: 'Date', render: (row) => day(row.createdAt) },
  { key: 'by', header: 'Changed by', render: (row) => row.changedByName },
  {
    key: 'values',
    header: 'Old value to new value',
    render: (row) =>
      `${row.label} ${row.oldValue ?? 'not set'} to ${
        row.newValue ?? 'not set'
      }`,
  },
  { key: 'reason', header: 'Reason', render: (row) => row.reason },
]

/** PMS-09b: every update keeps its date and author, and every change after approval its reason. */
export const GoalHistoryDrawer: React.FC<{
  historyKey: string | null
  onClose: () => void
  onRequestChange?: () => void
}> = ({ historyKey, onClose, onRequestChange }) => {
  const { history, isLoading, hasError } = useGoalHistory(historyKey)
  const goal = history?.goal
  const status = goal ? goalStatusPill(goal) : null

  return (
    <Drawer
      open={!!historyKey}
      size="lg"
      title={goal?.title ?? 'Goal history'}
      subtitle={
        goal
          ? [
              `${FRAMEWORKS[goal.framework].short}`,
              goal.approvedByName
                ? `approved by ${goal.approvedByName} on ${formatDateOnly(
                    goal.approvedAt,
                  )}`
                : null,
            ]
              .filter(Boolean)
              .join(', ')
          : undefined
      }
      leading={
        status ? (
          <Pill tone={status.tone} size="sm">
            {status.label}
          </Pill>
        ) : undefined
      }
      actions={
        onRequestChange && goal?.status === 'approved' && !goal.completedAt ? (
          <Button
            variant="outline"
            size="sm"
            disabled={!!goal.changeRequestedAt}
            onClick={onRequestChange}>
            {goal.changeRequestedAt ? 'Change requested' : 'Request a change'}
          </Button>
        ) : undefined
      }
      onClose={onClose}>
      {isLoading ? (
        <Spinner />
      ) : hasError || !history ? (
        <EmptyState
          title="We could not load the history"
          description="Check your connection and try again."
        />
      ) : (
        <div className={styles.stack}>
          <section className={styles.section}>
            <span className={styles.strong}>Update history</span>
            <span className={styles.muted}>
              Every update keeps its date, who made it and their note.
            </span>
            <DataTable
              ariaLabel="Update history"
              variant="plain"
              columns={updateColumns}
              data={history.updates}
              getRowKey={(row) => row.id}
              stackOnMobile
              emptyState={
                <p className={styles.muted}>
                  No numbers have been updated yet.
                </p>
              }
            />
          </section>
          <section className={styles.section}>
            <span className={styles.strong}>Changes after approval</span>
            <span className={styles.muted}>
              A manager records a reason for every change to an approved goal.
            </span>
            <DataTable
              ariaLabel="Changes after approval"
              variant="plain"
              columns={changeColumns}
              data={history.changes}
              getRowKey={(row) => row.id}
              stackOnMobile
              emptyState={
                <p className={styles.muted}>
                  The goal has not changed since it was approved.
                </p>
              }
            />
          </section>
        </div>
      )}
    </Drawer>
  )
}
