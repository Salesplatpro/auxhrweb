import React, { useState } from 'react'

import { Select } from '@/components/forms/Select'
import { PagePanel } from '@/components/layout/PagePanel'
import { Avatar, Button } from '@/components/ui'
import { Pill } from '@/components/ui/Pill'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { ChangeGoalDialog } from '@/features/people/components/goals/ChangeGoalDialog'
import {
  GoalDetail,
  GoalReview,
} from '@/features/people/components/goals/GoalReview'
import styles from '@/features/people/components/goals/Goals.module.scss'
import { CycleGoal } from '@/features/people/goalTypes'
import { useTeamGoals } from '@/features/people/hooks/useGoals'
import { teamPerformanceBase } from '@/features/people/services/peopleService'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import {
  FRAMEWORKS,
  goalStatusPill,
} from '@/features/people/utils/goalFrameworks'
import { nameParts } from '@/features/people/utils/nameParts'

const ALL = 'all'

type Status = 'waiting' | 'approved'

/** PMS-10: goals the manager's people sent for approval, and changes they asked for. */
export const GoalApprovals: React.FC<{ managerStaffId: string }> = ({
  managerStaffId,
}) => {
  const [status, setStatus] = useState<Status>('waiting')
  const [person, setPerson] = useState(ALL)
  const [open, setOpen] = useState<string | null>(null)
  const [changing, setChanging] = useState<{
    goal: CycleGoal
    staffId: string
  } | null>(null)
  const { data, mutate } = useTeamGoals(managerStaffId, status)

  if (!data || (status === 'waiting' && data.items.length === 0)) return null

  const people = [
    ...new Map(data.items.map((item) => [item.staff.id, item.staff])).values(),
  ]
  const items = data.items.filter(
    (item) => person === ALL || item.staff.id === person,
  )

  return (
    <PagePanel
      title="Goals waiting for your approval"
      hint={`${data.waiting} goal${data.waiting === 1 ? '' : 's'} from ${
        data.people
      } ${data.people === 1 ? 'person' : 'people'}`}>
      <div className={styles.cycleHead}>
        <SegmentedControl
          label="Show goals"
          options={[
            { value: 'waiting', label: 'Waiting' },
            { value: 'approved', label: 'Approved' },
          ]}
          value={[status]}
          onChange={(value) => setStatus((value[0] as Status) ?? 'waiting')}
        />
        {people.length > 1 && (
          <Select
            label="Person"
            name="approval-person"
            options={[
              { value: ALL, label: 'All people' },
              ...people.map((staff) => ({
                value: staff.id,
                label: staff.fullName,
              })),
            ]}
            value={person}
            onChange={setPerson}
          />
        )}
      </div>
      {items.length === 0 ? (
        <p className={styles.muted}>No goals here.</p>
      ) : (
        <ul className={styles.goalList}>
          {items.map(({ staff, goal }, index) => {
            const base = teamPerformanceBase(managerStaffId, staff.id)
            const expanded = open === goal.id || (open === null && index === 0)
            const pill = goal.changeRequestedAt
              ? { label: 'Change requested', tone: 'warning' as const }
              : goalStatusPill(goal)
            return (
              <li key={goal.id} className={styles.goal}>
                <header className={styles.goalHead}>
                  <span className={styles.person}>
                    <Avatar {...nameParts(staff.fullName)} size="md" />
                    <span className={styles.goalTitle}>
                      <span className={styles.strong}>
                        {expanded ? staff.fullName : goal.title}
                      </span>
                      <span className={styles.muted}>
                        {expanded
                          ? `${staff.jobTitle}${
                              goal.submittedAt
                                ? `, submitted ${formatDateOnly(
                                    goal.submittedAt,
                                  )}`
                                : ''
                            }`
                          : `${staff.fullName}, ${staff.jobTitle}`}
                      </span>
                    </span>
                  </span>
                  <span className={styles.cycleTitle}>
                    <Pill size="sm">{FRAMEWORKS[goal.framework].short}</Pill>
                    {expanded ? (
                      <Pill tone={pill.tone} size="sm">
                        {pill.label}
                      </Pill>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setOpen(goal.id)}>
                        Review
                      </Button>
                    )}
                  </span>
                </header>
                {expanded && (
                  <>
                    <span className={styles.strong}>{goal.title}</span>
                    <GoalDetail goal={goal} />
                    {goal.changeRequestNote && (
                      <p className={styles.returned}>
                        {staff.fullName} asked for a change:{' '}
                        {goal.changeRequestNote}
                      </p>
                    )}
                    {goal.status === 'submitted' ? (
                      <GoalReview
                        base={base}
                        goal={goal}
                        ownerName={staff.fullName}
                        onDone={() => {
                          setOpen(null)
                          void mutate()
                        }}
                      />
                    ) : (
                      goal.status === 'approved' &&
                      !goal.completedAt && (
                        <div className={styles.actions}>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setChanging({ goal, staffId: staff.id })
                            }>
                            Change goal
                          </Button>
                        </div>
                      )
                    )}
                  </>
                )}
              </li>
            )
          })}
        </ul>
      )}
      <ChangeGoalDialog
        base={
          changing ? teamPerformanceBase(managerStaffId, changing.staffId) : ''
        }
        goal={changing?.goal ?? null}
        onClose={() => setChanging(null)}
        onChanged={() => {
          setChanging(null)
          void mutate()
        }}
      />
    </PagePanel>
  )
}
