import React, { useEffect, useMemo, useState } from 'react'

import { Alert } from '@/components/feedback/Alert'
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { Select } from '@/components/forms/Select'
import { TextArea } from '@/components/forms/TextArea'
import { TextInput } from '@/components/forms/TextInput'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button, EmptyState } from '@/components/ui'
import { Spinner } from '@/components/ui/Spinner'

import { usePlan, usePlanChange } from '../../hooks/useOnboarding'
import {
  OnboardingPlan,
  PlanOutcomeInput,
  PlanTaskInput,
} from '../../onboardingTypes'
import { savePlan, sendPlan, startPlan } from '../../services/onboardingService'
import { OWNER_OPTIONS } from '../../utils/checklistRules'
import { formatDateOnly } from '../../utils/formatDate'
import { plural } from '../../utils/ladder'
import { firstNameOf } from '../../utils/nameParts'
import { dueDayLabel } from '../../utils/onboardingLabels'
import styles from './Onboarding.module.scss'

const MAX_OUTCOMES = 6

const addDays = (date: string, days: number) => {
  const value = new Date(`${date}T00:00:00Z`)
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

const tasksOf = (plan: OnboardingPlan): PlanTaskInput[] =>
  plan.tasks.map((task) => ({
    id: task.id,
    title: task.title,
    owner: task.owner ?? null,
    type: task.type,
    dueOn: task.dueOn ?? plan.startDate,
  }))

const outcomesOf = (plan: OnboardingPlan): PlanOutcomeInput[] =>
  plan.outcomes
    .filter((outcome) => !outcome.withdrawnAt)
    .map(({ id, title, measure, dueDay }) => ({ id, title, measure, dueDay }))

const sameOutcomes = (a: PlanOutcomeInput[], b: PlanOutcomeInput[]) =>
  JSON.stringify(a) === JSON.stringify(b)

const dueDaysOf = (plan: OnboardingPlan, outcomes: PlanOutcomeInput[]) =>
  [
    ...new Set([30, 60, plan.lengthDays, ...outcomes.map((o) => o.dueDay)]),
  ].sort((a, b) => a - b)

const reviewDaysLine = (plan: OnboardingPlan) => {
  const days = plan.checkins.map((slot) => slot.day)
  if (days.length === 0) return 'None'
  const last = days.pop()
  return days.length ? `Day ${days.join(', ')} and ${last}` : `Day ${last}`
}

interface EditorProps {
  plan: OnboardingPlan
  base: string
  onSaved: (plan: OnboardingPlan) => Promise<unknown>
  breadcrumb?: (staffName: string | null) => React.ReactNode
  onDone?: () => void
}

const Editor: React.FC<EditorProps> = ({
  plan,
  base,
  onSaved,
  breadcrumb,
  onDone,
}) => {
  const first = firstNameOf(plan.staffName)
  const sent = !!plan.sentAt
  const [tasks, setTasks] = useState(() => tasksOf(plan))
  const [outcomes, setOutcomes] = useState(() => outcomesOf(plan))
  const [reason, setReason] = useState('')
  const [showErrors, setShowErrors] = useState(false)
  const [confirmSend, setConfirmSend] = useState(false)
  const { run, isSaving } = usePlanChange(onSaved)

  useEffect(() => {
    setTasks(tasksOf(plan))
    setOutcomes(outcomesOf(plan))
  }, [plan])

  const changedOutcomes = sent && !sameOutcomes(outcomes, outcomesOf(plan))
  const missing =
    outcomes.some((o) => !o.title.trim() || !o.measure.trim()) ||
    tasks.some((task) => !task.title.trim() || !task.dueOn)
  const groups = useMemo(() => dueDaysOf(plan, outcomes), [plan, outcomes])

  const setTask = (index: number, patch: Partial<PlanTaskInput>) =>
    setTasks((list) =>
      list.map((task, at) => (at === index ? { ...task, ...patch } : task)),
    )
  const setOutcome = (index: number, patch: Partial<PlanOutcomeInput>) =>
    setOutcomes((list) =>
      list.map((outcome, at) =>
        at === index ? { ...outcome, ...patch } : outcome,
      ),
    )

  const valid = () => {
    setShowErrors(true)
    if (missing) return false
    return !(changedOutcomes && !reason.trim())
  }

  const input = () => ({
    editVersion: plan.editVersion,
    tasks: tasks.map((task) => ({ ...task, title: task.title.trim() })),
    outcomes: outcomes.map((outcome) => ({
      ...outcome,
      title: outcome.title.trim(),
      measure: outcome.measure.trim(),
    })),
    reason: changedOutcomes ? reason.trim() : null,
  })

  const save = async () => {
    if (!valid()) return
    const saved = await run(
      () => savePlan(base, input()),
      'We could not save the plan.',
      sent ? 'Changes saved' : 'Draft saved',
    )
    if (saved) {
      setReason('')
      setShowErrors(false)
      if (sent) onDone?.()
    }
  }

  const send = async () => {
    setConfirmSend(false)
    if (!valid()) return
    const sentPlan = await run(
      async () => {
        const saved = await savePlan(base, input())
        return sendPlan(base, saved.editVersion)
      },
      'We could not send the plan.',
      `Plan sent to ${first}`,
    )
    if (sentPlan) onDone?.()
  }

  return (
    <>
      {breadcrumb?.(plan.staffName)}
      <PageHero
        compact
        title={`Onboarding plan for ${plan.staffName}`}
        lead={`${plan.jobTitle}, starts ${formatDateOnly(plan.startDate)}, ${
          plan.lengthDays
        } days ending ${formatDateOnly(plan.endDate)}.`}
        actions={
          sent ? (
            <Button
              variant="ink"
              pill
              loading={isSaving}
              onClick={() => void save()}>
              Save changes
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                pill
                loading={isSaving}
                onClick={() => void save()}>
                Save draft
              </Button>
              <Button
                variant="ink"
                pill
                disabled={isSaving || outcomes.length === 0}
                onClick={() => setConfirmSend(true)}>
                Send to {first}
              </Button>
            </>
          )
        }
      />
      {plan.closedAt && (
        <Alert variant="info">
          This plan closed on {formatDateOnly(plan.closedAt)}. It can no longer
          change.
        </Alert>
      )}
      <div className={styles.split}>
        <div className={styles.stack}>
          <PagePanel
            title="Setup tasks"
            hint="Dates come from the start date. You can change any date or owner."
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setTasks((list) => [
                    ...list,
                    {
                      title: '',
                      owner: null,
                      type: null,
                      dueOn: plan.startDate,
                    },
                  ])
                }>
                Add task
              </Button>
            }>
            {tasks.length === 0 ? (
              <p className={styles.muted}>No setup tasks yet.</p>
            ) : (
              <div className={styles.stack}>
                {tasks.map((task, index) => (
                  <div
                    key={task.id ?? `new-${index}`}
                    className={styles.taskRow}>
                    <TextInput
                      title="Task"
                      name={`task-${index}`}
                      label="Task"
                      maxLength={120}
                      value={task.title}
                      error={
                        showErrors && !task.title.trim()
                          ? 'Name the task'
                          : undefined
                      }
                      onChange={(event) =>
                        setTask(index, { title: event.target.value })
                      }
                    />
                    <Select
                      label="Owner"
                      name={`owner-${index}`}
                      placeholder="Choose an owner"
                      options={OWNER_OPTIONS}
                      value={task.owner ?? ''}
                      onChange={(value) =>
                        setTask(index, {
                          owner: value as PlanTaskInput['owner'],
                        })
                      }
                    />
                    <TextInput
                      title="Due"
                      name={`due-${index}`}
                      label="Due"
                      type="date"
                      value={task.dueOn}
                      onChange={(event) =>
                        setTask(index, { dueOn: event.target.value })
                      }
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        setTasks((list) => list.filter((_, at) => at !== index))
                      }>
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </PagePanel>

          <PagePanel
            title="Expected outcomes"
            hint={`Write what ${first} should achieve and how you will know. ${first} will be asked to confirm each one.`}>
            <div className={styles.stack}>
              {groups.map((dueDay) => {
                const rows = outcomes
                  .map((outcome, index) => ({ outcome, index }))
                  .filter(({ outcome }) => outcome.dueDay === dueDay)
                return (
                  <section key={dueDay} className={styles.group}>
                    <div className={styles.between}>
                      <div>
                        <p className={styles.strong}>{dueDayLabel(dueDay)}</p>
                        <p className={styles.small}>
                          due{' '}
                          {formatDateOnly(addDays(plan.startDate, dueDay - 1))}
                        </p>
                      </div>
                      <span className={styles.small}>
                        {outcomes.length} of {MAX_OUTCOMES} outcomes used
                      </span>
                    </div>
                    {rows.map(({ outcome, index }, position) => (
                      <div
                        key={outcome.id ?? `new-${index}`}
                        className={styles.card}>
                        <div className={styles.between}>
                          <span className={styles.number}>{position + 1}</span>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setOutcomes((list) =>
                                list.filter((_, at) => at !== index),
                              )
                            }>
                            {outcome.id && sent ? 'Withdraw' : 'Remove'}
                          </Button>
                        </div>
                        <TextInput
                          title="Outcome"
                          name={`outcome-${index}`}
                          label="Outcome"
                          maxLength={200}
                          value={outcome.title}
                          error={
                            showErrors && !outcome.title.trim()
                              ? 'Write the outcome'
                              : undefined
                          }
                          onChange={(event) =>
                            setOutcome(index, { title: event.target.value })
                          }
                        />
                        <TextInput
                          title="How you will know"
                          name={`measure-${index}`}
                          label="How you will know"
                          maxLength={300}
                          value={outcome.measure}
                          error={
                            showErrors && !outcome.measure.trim()
                              ? 'Say how you will know it was met'
                              : undefined
                          }
                          onChange={(event) =>
                            setOutcome(index, { measure: event.target.value })
                          }
                        />
                        <Select
                          label="Due"
                          name={`outcome-due-${index}`}
                          options={groups.map((day) => ({
                            value: String(day),
                            label: dueDayLabel(day),
                          }))}
                          value={String(outcome.dueDay)}
                          onChange={(value) =>
                            setOutcome(index, { dueDay: Number(value) })
                          }
                        />
                      </div>
                    ))}
                    {outcomes.length < MAX_OUTCOMES && (
                      <div>
                        <button
                          type="button"
                          className={styles.linkButton}
                          onClick={() =>
                            setOutcomes((list) => [
                              ...list,
                              { title: '', measure: '', dueDay },
                            ])
                          }>
                          + Add outcome
                        </button>
                      </div>
                    )}
                  </section>
                )
              })}
            </div>
          </PagePanel>

          {changedOutcomes && (
            <PagePanel
              title="Why are you changing the outcomes?"
              hint={`${first} sees this reason and confirms the new version again.`}>
              <TextArea
                title="Reason for the change"
                name="reason"
                value={reason}
                maxLength={2000}
                required
                error={
                  showErrors && !reason.trim()
                    ? 'Give a reason for the change'
                    : undefined
                }
                onChange={(event) => setReason(event.target.value)}
              />
            </PagePanel>
          )}
        </div>

        <div className={styles.stack}>
          <PagePanel title="Plan summary">
            <dl className={styles.facts}>
              <div>
                <dt>Template</dt>
                <dd>
                  {plan.template
                    ? `${plan.template.name}${
                        plan.template.version
                          ? `, version ${plan.template.version}`
                          : ''
                      }`
                    : 'None'}
                </dd>
              </div>
              <div>
                <dt>Manager</dt>
                <dd>{plan.managerName ?? 'Not set'}</dd>
              </div>
              <div>
                <dt>Start date</dt>
                <dd>{formatDateOnly(plan.startDate)}</dd>
              </div>
              <div>
                <dt>Review dates</dt>
                <dd>{reviewDaysLine(plan)}</dd>
              </div>
              {sent && (
                <div>
                  <dt>Plan version</dt>
                  <dd>
                    {plan.version}, sent {formatDateOnly(plan.sentAt)}
                  </dd>
                </div>
              )}
            </dl>
          </PagePanel>
          <PagePanel title="What happens next">
            <ol className={styles.steps}>
              {[
                'You save the plan as a draft.',
                `You send it. ${first} gets it before the start date.`,
                `${first} answers Understood or I need clarity on each outcome.`,
                'You see the answers and any questions here.',
              ].map((step, index) => (
                <li key={step}>
                  <span className={styles.number}>{index + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <p className={styles.small}>
              Once sent, any change is saved as a new version with a reason, and{' '}
              {first} confirms it again.
            </p>
          </PagePanel>
        </div>
      </div>
      <ConfirmDialog
        open={confirmSend}
        variant="ink"
        title={`Send the plan to ${first}?`}
        description={`${first} gets an email and answers each of the ${plural(
          outcomes.length,
          'outcome',
        )}. After this, changes need a reason and a new confirmation.`}
        confirmLabel={`Send to ${first}`}
        isConfirming={isSaving}
        onConfirm={() => void send()}
        onCancel={() => setConfirmSend(false)}
      />
    </>
  )
}

interface PlanBuilderProps {
  base: string
  breadcrumb?: (staffName: string | null) => React.ReactNode
  /** Called after sending, or after saving a sent plan. */
  onDone?: () => void
}

/** N2: the plan HR or the manager reviews and sends to the new hire. */
export const PlanBuilder: React.FC<PlanBuilderProps> = ({
  base,
  breadcrumb,
  onDone,
}) => {
  const { plan, canStart, isLoading, hasError, isNotFound, mutate } =
    usePlan(base)
  const onSaved = (next: OnboardingPlan) =>
    mutate({ plan: next, canStart: false }, { revalidate: false })
  const { run, isSaving } = usePlanChange(onSaved)

  if (isLoading) return <Spinner />
  if (plan) {
    return (
      <Editor
        plan={plan}
        base={base}
        onSaved={onSaved}
        breadcrumb={breadcrumb}
        onDone={onDone}
      />
    )
  }
  return (
    <>
      {breadcrumb?.(null)}
      {hasError && !isNotFound ? (
        <EmptyState
          title="We could not load the plan"
          description="Check your connection and try again."
          action={<Button onClick={() => void mutate()}>Try again</Button>}
        />
      ) : (
        <EmptyState
          title="No onboarding plan"
          description={
            canStart
              ? 'Start a plan from the matching template, then adjust it.'
              : 'Plans are for the first 90 days of employment.'
          }
          action={
            canStart ? (
              <Button
                variant="ink"
                loading={isSaving}
                onClick={() =>
                  void run(
                    () => startPlan(base),
                    'We could not start the plan.',
                  )
                }>
                Start a plan
              </Button>
            ) : undefined
          }
        />
      )}
    </>
  )
}
