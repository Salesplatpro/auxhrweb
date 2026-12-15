import React, { useState } from 'react'

import { PagePanel } from '@/components/layout/PagePanel'
import { Button } from '@/components/ui'
import { Pill } from '@/components/ui/Pill'

import { CycleGoal } from '../../goalTypes'
import { useScopedCycleGoals } from '../../hooks/useGoals'
import { scopedGoalHistoryKey } from '../../services/goalService'
import { formatDateOnly } from '../../utils/formatDate'
import { FRAMEWORKS, goalStatusPill } from '../../utils/goalFrameworks'
import { ChangeGoalDialog } from './ChangeGoalDialog'
import { GoalHistoryDrawer } from './GoalHistoryDrawer'
import { GoalDetail, GoalReview } from './GoalReview'
import styles from './Goals.module.scss'

/** One person's goals in their current cycle, for their manager or HR. */
export const CycleGoalsCard: React.FC<{
  base: string
  ownerName: string
  readOnly: boolean
}> = ({ base, ownerName, readOnly }) => {
  const { data, mutate } = useScopedCycleGoals(base)
  const [history, setHistory] = useState<string | null>(null)
  const [changing, setChanging] = useState<CycleGoal | null>(null)

  if (!data?.cycle) return null
  const { cycle, goals } = data
  const waiting = goals.filter((goal) => goal.status === 'submitted').length

  return (
    <PagePanel
      title={`Goals in ${cycle.name}`}
      hint={`${FRAMEWORKS[cycle.framework].short}, day ${cycle.day} of ${
        cycle.days
      }${waiting ? `, ${waiting} waiting for approval` : ''}`}>
      {goals.length === 0 ? (
        <p className={styles.muted}>
          No goals have been sent for this cycle yet. Drafts stay with their
          owner until they are sent.
        </p>
      ) : (
        <ul className={styles.goalList}>
          {goals.map((goal) => {
            const status = goalStatusPill(goal)
            return (
              <li key={goal.id} className={styles.goal}>
                <header className={styles.goalHead}>
                  <span className={styles.goalTitle}>
                    <span className={styles.strong}>{goal.title}</span>
                    <span className={styles.muted}>
                      {goal.status === 'approved'
                        ? `${goal.progress}% overall, due ${formatDateOnly(
                            goal.dueOn,
                          )}`
                        : goal.submittedAt
                        ? `Submitted ${formatDateOnly(goal.submittedAt)}`
                        : `Due ${formatDateOnly(goal.dueOn)}`}
                    </span>
                  </span>
                  <Pill tone={status.tone} size="sm">
                    {status.label}
                  </Pill>
                </header>
                <GoalDetail goal={goal} />
                {goal.status === 'returned' && goal.returnNote && (
                  <p className={styles.muted}>
                    {goal.returnedByName ?? 'A reviewer'} asked for changes:{' '}
                    {goal.returnNote}
                  </p>
                )}
                {goal.changeRequestNote && (
                  <p className={styles.returned}>
                    {ownerName} asked for a change: {goal.changeRequestNote}
                  </p>
                )}
                {!readOnly && goal.status === 'submitted' && (
                  <GoalReview
                    base={base}
                    goal={goal}
                    ownerName={ownerName}
                    onDone={() => void mutate()}
                  />
                )}
                {goal.status === 'approved' && (
                  <div className={styles.actions}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setHistory(scopedGoalHistoryKey(base, goal.id))
                      }>
                      History and changes
                    </Button>
                    {!readOnly && !goal.completedAt && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setChanging(goal)}>
                        Change goal
                      </Button>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
      <GoalHistoryDrawer
        historyKey={history}
        onClose={() => setHistory(null)}
      />
      <ChangeGoalDialog
        base={base}
        goal={changing}
        onClose={() => setChanging(null)}
        onChanged={() => {
          setChanging(null)
          void mutate()
        }}
      />
    </PagePanel>
  )
}
