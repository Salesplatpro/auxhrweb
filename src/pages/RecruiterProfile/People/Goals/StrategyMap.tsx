import React, { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import useSWR from 'swr'

import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { peoplePaths } from '@/features/people/paths'
import {
  checkConflicts,
  dismissConflict,
  fetchStrategyMap,
  strategyMapKey,
} from '@/features/people/services/strategyMapService'
import { MapGoal } from '@/features/people/strategyMapTypes'
import {
  SCOPE_LABELS,
  TRACK_STATUS,
} from '@/features/people/utils/goalFrameworks'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './StrategyMap.module.scss'

const GoalCard: React.FC<{ goal: MapGoal; parentTitle: string | null }> = ({
  goal,
  parentTitle,
}) => (
  <li className={styles.goal}>
    <span className={styles.goalTitle}>{goal.title}</span>
    <span className={styles.muted}>
      {SCOPE_LABELS[goal.scope]}, {goal.ownerName}
      {parentTitle ? `. Supports: ${parentTitle}` : ''}
    </span>
    <span className={styles.progress}>
      {goal.progress}%
      {goal.track && (
        <Pill tone={TRACK_STATUS[goal.track].tone} size="sm">
          {TRACK_STATUS[goal.track].label}
        </Pill>
      )}
    </span>
  </li>
)

/** PMS-61: company and department goals by Balanced Scorecard perspective, with clash flags. */
export const StrategyMap = () => {
  const navigate = useNavigate()
  const { cycleId } = useParams<{ cycleId: string }>()
  const { organizationId } = usePeopleAccess()
  const key =
    organizationId && cycleId ? strategyMapKey(organizationId, cycleId) : null
  const { data, isLoading, error, mutate } = useSWR(key, fetchStrategyMap)
  const [isChecking, setChecking] = useState(false)

  const check = async () => {
    if (!key) return
    setChecking(true)
    try {
      const result = await checkConflicts(key)
      notify(
        'success',
        result.checked === 0
          ? 'Every pair has already been checked.'
          : `Checked ${result.checked} pairs and flagged ${result.flagged}.`,
      )
      await mutate()
    } catch (err) {
      notify('error', getErrorMessage(err, 'Could not check the goals.'))
    } finally {
      setChecking(false)
    }
  }

  const dismiss = async (flagId: string) => {
    if (!organizationId) return
    try {
      await dismissConflict(organizationId, flagId)
      await mutate()
    } catch (err) {
      notify('error', getErrorMessage(err, 'Could not dismiss this flag.'))
    }
  }

  const titles = new Map(
    (data?.perspectives ?? []).flatMap((p) =>
      p.goals.map((goal) => [goal.id, goal.title] as const),
    ),
  )
  const empty = data?.perspectives.every((p) => p.goals.length === 0)

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Goal cycles', to: peoplePaths.goalCycles },
          { label: 'Strategy map' },
        ]}
      />
      <PageHero
        compact
        kicker="People"
        title="Strategy map"
        lead="How company goals connect to each other across the four Balanced Scorecard perspectives."
        actions={
          <>
            <Button
              variant="ghost"
              onClick={() => navigate(peoplePaths.goalTree(cycleId ?? ''))}>
              Open the goal tree to edit goals
            </Button>
            <Button
              variant="outline"
              disabled={isChecking || !!empty}
              onClick={() => void check()}>
              {isChecking ? 'Checking' : 'Check for conflicts'}
            </Button>
          </>
        }
      />
      {isLoading ? (
        <Spinner />
      ) : error || !data ? (
        <EmptyState
          title="Couldn't load the strategy map"
          description="Refresh the page to try again."
        />
      ) : empty ? (
        <EmptyState
          title="Nothing to map yet"
          description="The map shows approved company and department goals set up with the Balanced Scorecard framework."
        />
      ) : (
        <>
          {data.perspectives.map((perspective) => (
            <PagePanel key={perspective.key} title={perspective.label}>
              {perspective.goals.length === 0 ? (
                <p className={styles.muted}>No goals in this perspective.</p>
              ) : (
                <ul className={styles.goals}>
                  {perspective.goals.map((goal) => (
                    <GoalCard
                      key={goal.id}
                      goal={goal}
                      parentTitle={
                        goal.parentGoalId
                          ? titles.get(goal.parentGoalId) ?? null
                          : null
                      }
                    />
                  ))}
                </ul>
              )}
            </PagePanel>
          ))}
          {data.truncated && (
            <p className={styles.muted}>
              Only the first goals are shown. Use the goal tree for the rest.
            </p>
          )}
          <PagePanel
            title="Goal conflict flags"
            hint="Goals under the same parent goal that may work against each other. Written by AI from the goal titles, as advice only. A dismissed flag stays dismissed.">
            {data.conflicts.length === 0 ? (
              <p className={styles.muted}>No open flags.</p>
            ) : (
              <ul className={styles.goals}>
                {data.conflicts.map((conflict) => (
                  <li key={conflict.id} className={styles.goal}>
                    <span className={styles.goalTitle}>
                      {conflict.goals.map((goal) => goal.title).join(' and ')}
                    </span>
                    <span className={styles.muted}>{conflict.reason}</span>
                    <span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => void dismiss(conflict.id)}>
                        Dismiss
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </PagePanel>
        </>
      )}
    </PageShell>
  )
}
