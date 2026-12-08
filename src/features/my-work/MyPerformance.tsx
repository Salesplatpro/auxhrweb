import React, { useState } from 'react'

import { PagePanel } from '@/components/layout/PagePanel'
import { Button, EmptyState } from '@/components/ui'
import { Spinner } from '@/components/ui/Spinner'
import { RatingTrendChart } from '@/features/people/components/performance/RatingTrendChart'
import {
  useMyPerformance,
  usePerformanceChange,
} from '@/features/people/hooks/usePerformance'
import {
  myPerformanceKey,
  setMyDevelopmentDone,
  setMyGoalProgress,
} from '@/features/people/services/peopleService'
import {
  CompletionRequest,
  Goal,
  MyPerformance as MyPerformanceData,
} from '@/features/people/types'
import { formatDateOnly } from '@/features/people/utils/formatDate'

import { CompletionAction } from './CompletionAction'
import { GoalReportAction } from './GoalReportAction'
import styles from './MyWork.module.scss'

const MAX_OWN_PROGRESS = 99

const GoalRow: React.FC<{
  goal: Goal
  staffId: string
  request: CompletionRequest | undefined
  isSaving: boolean
  onSave: (progress: number) => void
  onRequestChanged: (request: CompletionRequest | null) => void
}> = ({ goal, staffId, request, isSaving, onSave, onRequestChanged }) => {
  const [value, setValue] = useState(String(goal.progress))
  const [editing, setEditing] = useState(false)
  const parsed = Number(value)
  const isValid =
    value !== '' &&
    Number.isInteger(parsed) &&
    parsed >= 0 &&
    parsed <= MAX_OWN_PROGRESS
  const isComplete = !!goal.completedAt
  return (
    <li>
      <span className={styles.goalText}>
        <span className={styles.goalHead}>
          <strong>{goal.title}</strong>
          <span className={styles.muted}>{goal.progress}%</span>
        </span>
        <span className={styles.muted}>
          {goal.target ? `${goal.target} · ` : ''}Due{' '}
          {formatDateOnly(goal.dueOn)}
        </span>
        <span
          className={styles.bar}
          role="progressbar"
          aria-valuenow={goal.progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Progress on ${goal.title}`}>
          <span style={{ width: `${goal.progress}%` }} />
        </span>
        <CompletionAction
          staffId={staffId}
          itemType="goal"
          itemId={goal.id}
          title={goal.title}
          request={request}
          isComplete={isComplete}
          completedByName={goal.completedByName}
          onChanged={onRequestChanged}
        />
        <GoalReportAction staffId={staffId} goal={goal} />
      </span>
      {!isComplete &&
        (editing ? (
          <span className={styles.progressEdit}>
            <input
              type="number"
              min="0"
              max={MAX_OWN_PROGRESS}
              aria-label={`Percent done on ${goal.title}`}
              value={value}
              onChange={(event) => setValue(event.target.value)}
            />
            <Button
              size="sm"
              variant="outline"
              loading={isSaving}
              disabled={!isValid || parsed === goal.progress}
              onClick={() => {
                onSave(parsed)
                setEditing(false)
              }}>
              Save
            </Button>
          </span>
        ) : (
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            Update progress
          </Button>
        ))}
    </li>
  )
}

export const MyPerformance: React.FC<{
  staffId: string
  managerName?: string | null
  /** Inside a goal cycle the goals live on the Goals tab, so an empty list is left out. */
  hideGoalsWhenEmpty?: boolean
}> = ({ staffId, managerName, hideGoalsWhenEmpty = false }) => {
  const { performance, isLoading, hasError } = useMyPerformance(staffId)
  const { run, updateCache, pending } = usePerformanceChange<MyPerformanceData>(
    myPerformanceKey(staffId),
  )

  if (isLoading) return <Spinner />
  if (hasError || !performance) {
    return (
      <EmptyState
        title="Couldn't load your goals and reports"
        description="Something went wrong on our side. Refresh the page to try again."
      />
    )
  }

  const { goals, development, feedback, completionRequests } = performance

  const saveProgress = (goal: Goal, progress: number) =>
    run(
      goal.id,
      async () => {
        const saved = await setMyGoalProgress(staffId, goal.id, progress)
        await updateCache((current) => ({
          ...current,
          goals: current.goals.map((item) =>
            item.id === saved.id ? saved : item,
          ),
        }))
      },
      'Could not save your progress.',
    )

  const setDone = (itemId: string, done: boolean) =>
    run(
      itemId,
      async () => {
        const saved = await setMyDevelopmentDone(staffId, itemId, done)
        await updateCache((current) => ({
          ...current,
          development: current.development.map((item) =>
            item.id === saved.id ? saved : item,
          ),
        }))
      },
      'Could not update this item.',
    )

  return (
    <div className={styles.stack}>
      {!(hideGoalsWhenEmpty && goals.length === 0) && (
        <PagePanel
          title="My goals"
          hint={
            goals.length > 0
              ? `${
                  managerName ? `Approved by ${managerName} · ` : ''
                }update your progress every week`
              : undefined
          }>
          {goals.length === 0 ? (
            <p className={styles.muted}>No approved goals yet.</p>
          ) : (
            <ul className={styles.list}>
              {goals.map((goal) => (
                <GoalRow
                  key={goal.id}
                  goal={goal}
                  staffId={staffId}
                  request={completionRequests.find(
                    (request) => request.itemId === goal.id,
                  )}
                  isSaving={pending === goal.id}
                  onSave={(progress) => void saveProgress(goal, progress)}
                  onRequestChanged={(request) =>
                    void updateCache((current) => ({
                      ...current,
                      completionRequests: [
                        ...(request ? [request] : []),
                        ...current.completionRequests.filter(
                          (existing) => existing.itemId !== goal.id,
                        ),
                      ],
                    }))
                  }
                />
              ))}
            </ul>
          )}
        </PagePanel>
      )}

      {development.length > 0 && (
        <PagePanel title="My development plan">
          <ul className={styles.list}>
            {development.map((item) => (
              <li key={item.id} data-done={item.status === 'done' || undefined}>
                <label className={styles.task}>
                  <input
                    type="checkbox"
                    checked={item.status === 'done'}
                    disabled={pending === item.id}
                    onChange={(event) =>
                      void setDone(item.id, event.target.checked)
                    }
                  />
                  <span>
                    <strong>{item.weakArea}</strong>: {item.action}
                  </span>
                </label>
                {item.dueOn && (
                  <span className={styles.muted}>
                    Due {formatDateOnly(item.dueOn)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </PagePanel>
      )}

      {feedback.length > 0 && (
        <PagePanel title="My feedback">
          <div className={styles.stack}>
            <RatingTrendChart feedback={feedback} />
            <ul className={styles.reportList}>
              {[...feedback].reverse().map((row) => (
                <li key={row.id}>
                  <strong>
                    {row.month}: {row.rating} / 5
                  </strong>
                  {row.notes && <p className={styles.note}>{row.notes}</p>}
                  <span className={styles.muted}>From {row.byName}</span>
                </li>
              ))}
            </ul>
          </div>
        </PagePanel>
      )}
    </div>
  )
}
