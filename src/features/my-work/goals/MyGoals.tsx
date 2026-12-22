import React, { useState } from 'react'

import { Alert } from '@/components/feedback/Alert'
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { TextArea } from '@/components/forms/TextArea'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button, EmptyState } from '@/components/ui'
import { Pill } from '@/components/ui/Pill'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { Spinner } from '@/components/ui/Spinner'
import { GoalHistoryDrawer } from '@/features/people/components/goals/GoalHistoryDrawer'
import styles from '@/features/people/components/goals/Goals.module.scss'
import {
  CycleGoal,
  CycleGoalStatus,
  GoalSuggestion,
  MyGoals as MyGoalsData,
} from '@/features/people/goalTypes'
import { useMyGoals } from '@/features/people/hooks/useGoals'
import {
  useMyPerformance,
  usePerformanceChange,
} from '@/features/people/hooks/usePerformance'
import {
  deleteMyGoal,
  myGoalHistoryKey,
  proposeGoal,
  requestGoalChange,
  submitMyGoal,
  withdrawMyGoal,
} from '@/features/people/services/goalService'
import { myPerformanceKey } from '@/features/people/services/peopleService'
import { MyPerformance } from '@/features/people/types'
import {
  draftFromForm,
  emptyGoalForm,
  formFromGoal,
  formFromSuggestion,
} from '@/features/people/utils/cycleGoalForm'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { FRAMEWORKS } from '@/features/people/utils/goalFrameworks'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import { CompletionAction } from '../CompletionAction'
import { GoalReportAction } from '../GoalReportAction'
import { GoalAction, GoalCard } from './GoalCard'
import { GoalForm, GoalFormTarget } from './GoalForm'
import { SuggestedGoals } from './SuggestedGoals'

const FILTERS: {
  key: string
  label: string
  status: CycleGoalStatus | null
}[] = [
  { key: 'all', label: 'All', status: null },
  { key: 'approved', label: 'Approved', status: 'approved' },
  { key: 'draft', label: 'Not sent', status: 'draft' },
  { key: 'submitted', label: 'Waiting', status: 'submitted' },
  { key: 'returned', label: 'Changes', status: 'returned' },
]

const cycleDates = (data: MyGoalsData) => {
  const cycle = data.cycle!
  return `${formatDateOnly(cycle.startsOn)} to ${formatDateOnly(
    cycle.endsOn,
  )}, day ${cycle.day}`
}

/** PMS-09: the person's goals in the cycle they work to today. */
export const MyGoals: React.FC<{ staffId: string }> = ({ staffId }) => {
  const { data, isLoading, hasError, mutate } = useMyGoals(staffId)
  const { performance } = useMyPerformance(staffId)
  const { updateCache } = usePerformanceChange<MyPerformance>(
    myPerformanceKey(staffId),
  )
  const [filter, setFilter] = useState('all')
  const [form, setForm] = useState<GoalFormTarget | null>(null)
  const [suggesting, setSuggesting] = useState(false)
  const [accepting, setAccepting] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<CycleGoal | null>(null)
  const [history, setHistory] = useState<CycleGoal | null>(null)
  const [asking, setAsking] = useState(false)
  const [changeNote, setChangeNote] = useState('')

  if (isLoading) return <Spinner />
  if (hasError || !data) {
    return (
      <EmptyState
        title="We could not load your goals"
        description="Something went wrong on our side. Refresh the page to try again."
      />
    )
  }
  if (!data.cycle) {
    return (
      <EmptyState
        title="There is no goal cycle for you right now"
        description="When HR starts a goal cycle that covers you, you can propose your goals here."
      />
    )
  }

  const cycle = data.cycle
  const scope = data.allowedScopes[0] ?? 'self'
  const replace = (goal: CycleGoal) =>
    void mutate(
      (current) =>
        current && {
          ...current,
          goals: current.goals.some((item) => item.id === goal.id)
            ? current.goals.map((item) => (item.id === goal.id ? goal : item))
            : [...current.goals, goal],
        },
      { revalidate: false },
    )

  const openNew = () =>
    setForm({
      goal: null,
      initial: emptyGoalForm(cycle.framework, scope),
      suggested: false,
    })

  const run = async (goal: CycleGoal, work: () => Promise<void>) => {
    setBusy(goal.id)
    try {
      await work()
    } catch (err) {
      notify('error', getErrorMessage(err, 'We could not update the goal.'))
      void mutate()
    } finally {
      setBusy(null)
    }
  }

  const onAction = (action: GoalAction, goal: CycleGoal) => {
    if (action === 'history') return setHistory(goal)
    if (action === 'delete') return setDeleting(goal)
    if (action === 'submit') {
      return void run(goal, async () => {
        replace(await submitMyGoal(staffId, goal))
        notify('success', `Sent to ${data.approverName ?? 'HR'} for approval.`)
      })
    }
    if (action === 'withdraw') {
      return void run(goal, async () => {
        replace(await withdrawMyGoal(staffId, goal.id))
        notify('success', 'Goal withdrawn. It is a draft again.')
      })
    }
    if (goal.status === 'submitted') {
      return void run(goal, async () => {
        const draft = await withdrawMyGoal(staffId, goal.id)
        replace(draft)
        setForm({ goal: draft, initial: formFromGoal(draft), suggested: false })
      })
    }
    setForm({ goal, initial: formFromGoal(goal), suggested: false })
  }

  const accept = async (suggestion: GoalSuggestion) => {
    setAccepting(suggestion.key)
    try {
      const goal = await proposeGoal(
        staffId,
        draftFromForm(
          cycle.framework,
          formFromSuggestion(cycle.framework, scope, suggestion),
        ),
        { submit: false, suggested: true },
      )
      replace(goal)
      notify(
        'success',
        'Saved as a draft. Check it, then send it for approval.',
      )
    } catch (err) {
      notify('error', getErrorMessage(err, 'We could not save the suggestion.'))
    } finally {
      setAccepting(null)
    }
  }

  const removeDraft = async () => {
    if (!deleting) return
    const goal = deleting
    await run(goal, async () => {
      await deleteMyGoal(staffId, goal.id)
      setDeleting(null)
      void mutate(
        (current) =>
          current && {
            ...current,
            goals: current.goals.filter((item) => item.id !== goal.id),
          },
        { revalidate: false },
      )
      notify('success', 'Draft deleted.')
    })
  }

  const askForChange = async () => {
    if (!history || !changeNote.trim()) return
    const goal = history
    await run(goal, async () => {
      const updated = await requestGoalChange(
        staffId,
        goal.id,
        changeNote.trim(),
      )
      replace(updated)
      setAsking(false)
      setChangeNote('')
      setHistory(null)
      notify('success', 'Your manager has been asked to change the goal.')
    })
  }

  const count = (status: CycleGoalStatus | null) =>
    status
      ? data.goals.filter((goal) => goal.status === status).length
      : data.goals.length
  const active = FILTERS.find((item) => item.key === filter) ?? FILTERS[0]!
  const shown = active.status
    ? data.goals.filter((goal) => goal.status === active.status)
    : data.goals
  const requests = performance?.completionRequests ?? []

  return (
    <div className={styles.stack}>
      <PagePanel>
        <div className={styles.cycleHead}>
          <span className={styles.goalTitle}>
            <span className={styles.cycleTitle}>
              <span className={styles.strong}>{cycle.name} goal cycle</span>
              <Pill size="sm">{FRAMEWORKS[cycle.framework].short}</Pill>
            </span>
            <span className={styles.muted}>{cycleDates(data)}</span>
          </span>
          <div className={styles.actions}>
            <Button variant="outline" onClick={() => setSuggesting(true)}>
              See suggested goals
            </Button>
            <Button variant="ink" pill onClick={openNew}>
              Propose a goal
            </Button>
          </div>
        </div>
      </PagePanel>

      {data.goals.length === 0 ? (
        <EmptyState
          title="You have no goals yet"
          description={`Propose your first goal, or start from a suggestion based on your role. ${
            data.approverName ?? 'HR'
          } approves each goal before it counts.`}
          action={
            <div className={styles.actions}>
              <Button variant="outline" onClick={() => setSuggesting(true)}>
                See suggested goals
              </Button>
              <Button onClick={openNew}>Propose a goal</Button>
            </div>
          }
        />
      ) : (
        <>
          <SegmentedControl
            label="Show goals"
            options={FILTERS.map((item) => ({
              value: item.key,
              label: `${item.label} ${count(item.status)}`,
            }))}
            value={[active.key]}
            onChange={(value) => setFilter(value[0] ?? 'all')}
          />
          <Alert variant="info">
            Numbers you enter are the record for your goals. Each update keeps
            its date and your note, and reaching 100% needs a completion request
            your manager approves.
          </Alert>
          {shown.length === 0 ? (
            <p className={styles.muted}>No goals here.</p>
          ) : (
            <div className={styles.goalList}>
              {shown.map((goal) => (
                <GoalCard
                  key={goal.id}
                  staffId={staffId}
                  goal={goal}
                  approverName={data.approverName}
                  busy={busy === goal.id}
                  onAction={onAction}
                  onUpdated={replace}
                  extra={
                    <>
                      <GoalReportAction staffId={staffId} goal={goal} />
                      <CompletionAction
                        staffId={staffId}
                        itemType="goal"
                        itemId={goal.id}
                        title={goal.title}
                        request={requests.find(
                          (request) => request.itemId === goal.id,
                        )}
                        isComplete={!!goal.completedAt}
                        completedByName={null}
                        onChanged={(request) => {
                          void updateCache((current) => ({
                            ...current,
                            completionRequests: [
                              ...(request ? [request] : []),
                              ...current.completionRequests.filter(
                                (existing) => existing.itemId !== goal.id,
                              ),
                            ],
                          }))
                          if (request?.status === 'approved') void mutate()
                        }}
                      />
                    </>
                  }
                />
              ))}
            </div>
          )}
        </>
      )}

      <GoalForm
        staffId={staffId}
        cycle={cycle}
        approverName={data.approverName}
        allowedScopes={data.allowedScopes}
        companyValues={data.companyValues}
        tools={data.tools}
        target={form}
        onClose={() => setForm(null)}
        onSaved={(goal) => {
          replace(goal)
          setForm(null)
        }}
      />
      <SuggestedGoals
        staffId={staffId}
        open={suggesting}
        accepting={accepting}
        onClose={() => setSuggesting(false)}
        onAccept={(suggestion) => void accept(suggestion)}
        onEdit={(suggestion) => {
          setSuggesting(false)
          setForm({
            goal: null,
            initial: formFromSuggestion(cycle.framework, scope, suggestion),
            suggested: true,
          })
        }}
      />
      <GoalHistoryDrawer
        historyKey={history ? myGoalHistoryKey(staffId, history.id) : null}
        onClose={() => setHistory(null)}
        onRequestChange={() => setAsking(true)}
      />
      <ConfirmDialog
        open={asking}
        title="Request a change"
        description="An approved goal stays as it is until your manager changes it. Say what should change and why."
        confirmLabel="Send request"
        variant="ink"
        confirmDisabled={!changeNote.trim()}
        isConfirming={!!history && busy === history.id}
        onCancel={() => setAsking(false)}
        onConfirm={() => void askForChange()}>
        <TextArea
          title="What should change"
          name="change-request"
          rows={3}
          maxLength={500}
          value={changeNote}
          onChange={(event) => setChangeNote(event.target.value)}
        />
      </ConfirmDialog>
      <ConfirmDialog
        open={!!deleting}
        title="Delete this draft?"
        description="The draft is removed. You can propose the goal again at any time."
        confirmLabel="Delete draft"
        variant="danger"
        isConfirming={!!deleting && busy === deleting.id}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void removeDraft()}
      />
    </div>
  )
}
