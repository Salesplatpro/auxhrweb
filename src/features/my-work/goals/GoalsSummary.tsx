import React from 'react'

import { PagePanel } from '@/components/layout/PagePanel'
import { Button } from '@/components/ui'
import { Pill } from '@/components/ui/Pill'
import styles from '@/features/people/components/goals/Goals.module.scss'
import { useMyGoals } from '@/features/people/hooks/useGoals'
import { FRAMEWORKS, GOAL_STATUS } from '@/features/people/utils/goalFrameworks'

const SHOWN = 5

/** PMS-28: the overview's short list of this cycle's goals. */
export const GoalsSummary: React.FC<{
  staffId: string
  onOpen: () => void
}> = ({ staffId, onOpen }) => {
  const { data } = useMyGoals(staffId)
  if (!data?.cycle) return null
  const { cycle, goals } = data

  return (
    <PagePanel
      title="Goals this cycle"
      hint={`${cycle.name} ${FRAMEWORKS[cycle.framework].short}, day ${
        cycle.day
      } of ${cycle.days}`}
      action={
        <Button variant="ghost" size="sm" onClick={onOpen}>
          See all goals
        </Button>
      }>
      {goals.length === 0 ? (
        <p className={styles.muted}>
          You have no goals in this cycle yet. Open your goals to propose one.
        </p>
      ) : (
        <ul className={styles.summaryList}>
          {goals.slice(0, SHOWN).map((goal) => {
            const status = goal.completedAt
              ? { label: 'Complete', tone: 'success' as const }
              : goal.status === 'draft'
              ? { label: 'Not sent yet', tone: 'neutral' as const }
              : GOAL_STATUS[goal.status]
            return (
              <li key={goal.id}>
                <span className={styles.strong}>{goal.title}</span>
                <span className={styles.muted}>
                  {goal.status === 'approved' ? `${goal.progress}%` : ''}
                </span>
                <Pill tone={status.tone} size="sm">
                  {status.label}
                </Pill>
              </li>
            )
          })}
        </ul>
      )}
    </PagePanel>
  )
}
