import React, { useEffect, useState } from 'react'

import { Alert } from '@/components/feedback/Alert'
import { CheckBox } from '@/components/forms/CheckBox'
import { Select } from '@/components/forms/Select'
import { TextArea } from '@/components/forms/TextArea'
import { TextInput } from '@/components/forms/TextInput'
import { Button } from '@/components/ui'
import { Drawer } from '@/components/ui/Drawer/Drawer'
import { Pill } from '@/components/ui/Pill'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import styles from '@/features/people/components/goals/Goals.module.scss'
import {
  CycleGoal,
  CycleSummary,
  GoalPerspective,
  GoalScope,
  ToolChoice,
} from '@/features/people/goalTypes'
import { useLinkOptions } from '@/features/people/hooks/useGoals'
import { editMyGoal, proposeGoal } from '@/features/people/services/goalService'
import {
  draftFromForm,
  emptyRow,
  goalFormProblem,
  GoalFormState,
  MAX_KEY_RESULTS,
  MIN_KEY_RESULTS,
  ResultRow,
  weightTotal,
} from '@/features/people/utils/cycleGoalForm'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import {
  FRAMEWORKS,
  PERSPECTIVE_LABELS,
  PERSPECTIVE_ORDER,
  SCOPE_LABELS,
} from '@/features/people/utils/goalFrameworks'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

const NONE = '__none__'
const ENTERED = '__entered__'

const optionLabel = (value: string) => {
  const words = value.replace(/_/g, ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const FREQUENCIES = [
  { value: NONE, label: 'Only when I update it' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'daily', label: 'Daily' },
]

export interface GoalFormTarget {
  goal: CycleGoal | null
  initial: GoalFormState
  suggested: boolean
}

/**
 * PMS-07, PMS-25 and PMS-40: one form for the three templates. KPI and Balanced Scorecard goals
 * have one measure, OKR objectives have two to five key results.
 */
export const GoalForm: React.FC<{
  staffId: string
  cycle: CycleSummary
  approverName: string | null
  allowedScopes: GoalScope[]
  companyValues: string[]
  tools: ToolChoice[]
  target: GoalFormTarget | null
  onClose: () => void
  onSaved: (goal: CycleGoal) => void
}> = ({
  staffId,
  cycle,
  approverName,
  allowedScopes,
  companyValues,
  tools,
  target,
  onClose,
  onSaved,
}) => {
  const framework = cycle.framework
  const [form, setForm] = useState<GoalFormState | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState<'draft' | 'submit' | null>(null)
  const { parents, priorities } = useLinkOptions(staffId, !!target)

  useEffect(() => {
    setForm(target ? target.initial : null)
    setProblem(null)
  }, [target])

  if (!target || !form) return null

  const set = (patch: Partial<GoalFormState>) => {
    setForm((current) => (current ? { ...current, ...patch } : current))
    setProblem(null)
  }

  const setRow = (key: string, patch: Partial<ResultRow>) =>
    set({
      results: form.results.map((row) =>
        row.key === key ? { ...row, ...patch } : row,
      ),
    })

  const save = async (submit: boolean) => {
    const found = goalFormProblem(framework, form)
    if (found) {
      setProblem(found)
      return
    }
    setBusy(submit ? 'submit' : 'draft')
    try {
      const draft = draftFromForm(framework, form)
      const saved = target.goal
        ? await editMyGoal(
            staffId,
            target.goal.id,
            draft,
            target.goal.version,
            submit,
          )
        : await proposeGoal(staffId, draft, {
            submit,
            suggested: target.suggested,
          })
      notify(
        'success',
        submit
          ? `Sent to ${approverName ?? 'HR'} for approval.`
          : 'Draft saved.',
      )
      onSaved(saved)
    } catch (err) {
      setProblem(getErrorMessage(err, 'We could not save the goal.'))
    } finally {
      setBusy(null)
    }
  }

  const guide = FRAMEWORKS[framework]
  const goesTo = `This goal goes to ${approverName ?? 'HR'} for approval.`
  const single = form.results[0]!
  const weights = weightTotal(form)
  const usesWeights = form.results.some((row) => row.weight.trim())
  const linkLabel =
    framework === 'okr' ? 'Linked objective' : 'Linked to a parent goal'

  const numbers = (row: ResultRow, startLabel: string) => (
    <div className={styles.numbers}>
      <TextInput
        title={startLabel}
        label={startLabel}
        name={`start-${row.key}`}
        inputMode="decimal"
        value={row.start}
        onChange={(event) => setRow(row.key, { start: event.target.value })}
      />
      <TextInput
        title="Target"
        label="Target"
        name={`target-${row.key}`}
        inputMode="decimal"
        value={row.target}
        onChange={(event) => setRow(row.key, { target: event.target.value })}
      />
    </div>
  )

  const measureFields = (row: ResultRow) => (
    <div className={styles.numbers}>
      <TextInput
        title="What is measured"
        label={framework === 'bsc' ? 'Measure' : 'What is measured'}
        name={`measure-${row.key}`}
        maxLength={120}
        placeholder="For example, demos booked"
        value={row.measure}
        onChange={(event) => setRow(row.key, { measure: event.target.value })}
      />
      <TextInput
        title="Unit"
        label="Unit"
        name={`unit-${row.key}`}
        maxLength={40}
        placeholder="For example, count, days or percent"
        value={row.unit}
        onChange={(event) => setRow(row.key, { unit: event.target.value })}
      />
    </div>
  )

  const sourceFields = (row: ResultRow) => {
    if (tools.length === 0) {
      return (
        <p className={styles.muted}>
          Where the number comes from: entered by you. Your company has not
          connected any tools yet.
        </p>
      )
    }
    const tool = tools.find((item) => item.provider === row.source)
    return (
      <>
        <Select
          label="Where the number comes from"
          name={`source-${row.key}`}
          options={[
            { value: ENTERED, label: 'Entered by you' },
            ...tools.map((item) => ({
              value: item.provider,
              label: item.label,
            })),
          ]}
          value={tool ? tool.provider : ENTERED}
          onChange={(value) =>
            setRow(row.key, {
              source: value === ENTERED ? '' : value,
              sourceConfig: {},
            })
          }
        />
        {tool && (
          <div className={styles.numbers}>
            {tool.configFields.map((field) => {
              const label = field.optional
                ? `${field.label} (optional)`
                : field.label
              const value = row.sourceConfig[field.key] ?? ''
              const change = (next: string) =>
                setRow(row.key, {
                  sourceConfig: { ...row.sourceConfig, [field.key]: next },
                })
              return field.options ? (
                <Select
                  key={field.key}
                  label={label}
                  name={`${field.key}-${row.key}`}
                  options={field.options.map((option) => ({
                    value: option,
                    label: optionLabel(option),
                  }))}
                  value={value || null}
                  onChange={change}
                />
              ) : (
                <TextInput
                  key={field.key}
                  title={label}
                  label={label}
                  name={`${field.key}-${row.key}`}
                  placeholder={field.hint}
                  value={value}
                  onChange={(event) => change(event.target.value)}
                />
              )
            })}
          </div>
        )}
      </>
    )
  }

  return (
    <Drawer
      open
      size="lg"
      title={target.goal ? 'Edit goal' : 'Propose a goal'}
      subtitle={`${cycle.name} ${guide.short}, goes to ${
        approverName ?? 'HR'
      } for approval`}
      leading={<Pill size="sm">{guide.short}</Pill>}
      onClose={onClose}
      footer={
        <div className={styles.drawerFooter}>
          <span className={styles.muted}>{goesTo}</span>
          <div className={styles.actions}>
            <Button
              variant="outline"
              loading={busy === 'draft'}
              disabled={busy !== null}
              onClick={() => void save(false)}>
              Save draft
            </Button>
            <Button
              variant="ink"
              loading={busy === 'submit'}
              disabled={busy !== null}
              onClick={() => void save(true)}>
              Submit for approval
            </Button>
          </div>
        </div>
      }>
      <div className={styles.form}>
        {problem && <Alert variant="error">{problem}</Alert>}
        {allowedScopes.length > 1 && (
          <Select
            label="Who the goal is for"
            name="goal-scope"
            options={allowedScopes.map((scope) => ({
              value: scope,
              label: SCOPE_LABELS[scope],
            }))}
            value={form.scope}
            onChange={(value) => set({ scope: value as GoalScope })}
          />
        )}
        {framework === 'bsc' && (
          <div className={styles.field}>
            <span className={styles.label}>Perspective</span>
            <SegmentedControl
              label="Perspective"
              options={PERSPECTIVE_ORDER.map((perspective) => ({
                value: perspective,
                label: PERSPECTIVE_LABELS[perspective],
              }))}
              value={form.perspective ? [form.perspective] : []}
              onChange={(value) =>
                set({ perspective: value[0] as GoalPerspective })
              }
            />
          </div>
        )}
        <TextInput
          title={framework === 'kpi' ? 'Goal title' : 'Objective'}
          label={framework === 'kpi' ? 'Goal title' : 'Objective'}
          name="goal-title"
          maxLength={200}
          value={form.title}
          onChange={(event) => set({ title: event.target.value })}
        />
        {framework === 'okr' && (
          <TextArea
            title="Why it matters"
            name="goal-description"
            rows={3}
            maxLength={1000}
            value={form.description}
            onChange={(event) => set({ description: event.target.value })}
          />
        )}

        {framework === 'okr' ? (
          <div className={styles.field}>
            <span className={styles.fieldHead}>
              <span className={styles.label}>Key results</span>
              <span className={styles.muted}>
                {MIN_KEY_RESULTS} to {MAX_KEY_RESULTS} allowed
                {usesWeights ? `, weights add up to ${weights}%` : ''}
              </span>
            </span>
            <ol className={styles.results}>
              {form.results.map((row, index) => (
                <li key={row.key} className={styles.result}>
                  <span className={styles.resultHead}>
                    <span className={styles.strong}>
                      Key result {index + 1}
                    </span>
                    {form.results.length > MIN_KEY_RESULTS && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          set({
                            results: form.results.filter(
                              (other) => other.key !== row.key,
                            ),
                          })
                        }>
                        Remove
                      </Button>
                    )}
                  </span>
                  <TextInput
                    title="What you will achieve"
                    label="What you will achieve"
                    name={`title-${row.key}`}
                    maxLength={200}
                    value={row.title}
                    onChange={(event) =>
                      setRow(row.key, { title: event.target.value })
                    }
                  />
                  {measureFields(row)}
                  <div className={styles.threeNumbers}>
                    <TextInput
                      title="Start value"
                      label="Start value"
                      name={`start-${row.key}`}
                      inputMode="decimal"
                      value={row.start}
                      onChange={(event) =>
                        setRow(row.key, { start: event.target.value })
                      }
                    />
                    <TextInput
                      title="Target"
                      label="Target"
                      name={`target-${row.key}`}
                      inputMode="decimal"
                      value={row.target}
                      onChange={(event) =>
                        setRow(row.key, { target: event.target.value })
                      }
                    />
                    <TextInput
                      title="Weight"
                      label="Weight (%)"
                      name={`weight-${row.key}`}
                      inputMode="decimal"
                      placeholder="Optional"
                      value={row.weight}
                      onChange={(event) =>
                        setRow(row.key, { weight: event.target.value })
                      }
                    />
                  </div>
                  {sourceFields(row)}
                </li>
              ))}
            </ol>
            {form.results.length < MAX_KEY_RESULTS && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => set({ results: [...form.results, emptyRow()] })}>
                + Add key result
              </Button>
            )}
          </div>
        ) : (
          <>
            {measureFields(single)}
            {numbers(
              single,
              framework === 'bsc' ? 'Current' : 'Starting value',
            )}
            {sourceFields(single)}
          </>
        )}

        {framework === 'kpi' && (
          <Select
            label="Check how often"
            name="goal-frequency"
            options={FREQUENCIES}
            value={form.reportFrequency ?? NONE}
            onChange={(value) =>
              set({
                reportFrequency:
                  value === NONE
                    ? null
                    : (value as GoalFormState['reportFrequency']),
              })
            }
          />
        )}
        {framework === 'bsc' && (
          <TextInput
            title="Initiative"
            label="Initiative"
            name="goal-initiative"
            maxLength={500}
            placeholder="What you will do to move the measure"
            value={form.initiative}
            onChange={(event) => set({ initiative: event.target.value })}
          />
        )}

        <Select
          label={linkLabel}
          name="goal-parent"
          options={[
            { value: NONE, label: 'Not linked' },
            ...parents.map((parent) => ({
              value: parent.id,
              label: parent.title,
              description: `${SCOPE_LABELS[parent.scope]}, owned by ${
                parent.ownerName
              }`,
            })),
          ]}
          value={form.parentGoalId ?? NONE}
          onChange={(value) =>
            set({ parentGoalId: value === NONE ? null : value })
          }
        />
        {framework !== 'okr' && (
          <Select
            label="Linked company priority"
            name="goal-priority"
            options={[
              { value: NONE, label: 'Not linked' },
              ...priorities.map((priority) => ({
                value: priority.id,
                label: priority.title,
              })),
            ]}
            value={form.companyPriorityId ?? NONE}
            onChange={(value) =>
              set({ companyPriorityId: value === NONE ? null : value })
            }
          />
        )}
        {framework !== 'okr' && (
          <TextInput
            title="Due date"
            label="Due date"
            name="goal-due"
            type="date"
            hint={`Leave empty to use the end of the cycle, ${formatDateOnly(
              cycle.endsOn,
            )}.`}
            value={form.dueOn}
            onChange={(event) => set({ dueOn: event.target.value })}
          />
        )}
        {companyValues.length > 0 && (
          <div className={styles.field}>
            <span className={styles.label}>
              Company values this goal supports
            </span>
            <SegmentedControl
              label="Company values this goal supports"
              multiple
              options={companyValues.map((value) => ({ value, label: value }))}
              value={form.companyValues}
              onChange={(value) => set({ companyValues: value })}
            />
          </div>
        )}
        {form.scope !== 'self' && (
          <div className={styles.field}>
            <CheckBox
              name="goal-roll-up"
              label="Roll up progress from linked goals"
              checked={form.rollUp}
              onChange={(event) => set({ rollUp: event.target.checked })}
            />
            <span className={styles.muted}>
              Progress becomes the average of the approved goals linked to this
              one, each counting the same. Its numbers are not entered by hand.
            </span>
          </div>
        )}
        <div className={styles.field}>
          <CheckBox
            name="goal-private"
            label="Keep this goal private"
            checked={form.isPrivate}
            onChange={(event) => set({ isPrivate: event.target.checked })}
          />
          <span className={styles.muted}>
            Only you and your management chain can see it. It is left out of the
            company goal tree.
          </span>
        </div>
      </div>
    </Drawer>
  )
}
