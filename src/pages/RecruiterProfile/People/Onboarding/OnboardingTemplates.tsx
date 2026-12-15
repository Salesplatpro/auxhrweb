import React, { useEffect, useState } from 'react'

import { Select } from '@/components/forms/Select'
import { TextInput } from '@/components/forms/TextInput'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { FilterChip } from '@/components/ui/FilterChip/FilterChip'
import { Spinner } from '@/components/ui/Spinner'
import styles from '@/features/people/components/onboarding/Onboarding.module.scss'
import { useTemplates } from '@/features/people/hooks/useOnboarding'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import {
  OnboardingTemplate,
  TaskType,
  TemplateInput,
  TemplateList,
} from '@/features/people/onboardingTypes'
import { peoplePaths } from '@/features/people/paths'
import {
  createTemplate,
  duplicateTemplate,
  saveTemplate,
} from '@/features/people/services/onboardingService'
import { TaskOwner } from '@/features/people/types'
import { OWNER_OPTIONS } from '@/features/people/utils/checklistRules'
import { plural } from '@/features/people/utils/ladder'
import {
  dueDayLabel,
  groupByDueDay,
  TASK_TYPE_OPTIONS,
} from '@/features/people/utils/onboardingLabels'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

const MAX_OUTCOMES = 6
const MAX_TASKS = 30
const OUTCOME_DAYS = [30, 60, 90]
const EVERYONE = ''

const EMPTY: TemplateInput = {
  name: '',
  departmentId: null,
  jobRoleId: null,
  tasks: [],
  outcomes: [],
}

const inputOf = (template: OnboardingTemplate | null): TemplateInput =>
  template
    ? {
        name: template.name,
        departmentId: template.departmentId,
        jobRoleId: template.jobRoleId,
        tasks: template.tasks,
        outcomes: template.outcomes,
      }
    : EMPTY

const usedFor = (template: OnboardingTemplate) => {
  if (template.isDefault) return 'Used for new hires with no matching template.'
  const target = template.jobRoleTitle ?? template.departmentName
  return target
    ? `Used for new hires in ${target}.`
    : 'Not linked to a role or department yet.'
}

const problemOf = (input: TemplateInput) => {
  if (!input.name.trim()) return 'Name the template.'
  if (input.tasks.some((task) => !task.title.trim()))
    return 'Name every setup task.'
  if (
    input.tasks.some(
      (task) =>
        !Number.isInteger(task.dueDay) ||
        task.dueDay < -60 ||
        task.dueDay > 180,
    )
  ) {
    return 'Due days run from 60 days before the start to 180 days after.'
  }
  if (input.outcomes.some((o) => !o.title.trim() || !o.measure.trim())) {
    return 'Each outcome needs a title and how you will know it was met.'
  }
  return null
}

interface EditorProps {
  organizationId: string
  template: OnboardingTemplate | null
  data: TemplateList
  onSaved: (template: OnboardingTemplate) => Promise<unknown>
}

const TemplateEditor: React.FC<EditorProps> = ({
  organizationId,
  template,
  data,
  onSaved,
}) => {
  const [values, setValues] = useState(() => inputOf(template))
  const [saving, setSaving] = useState<'save' | 'duplicate' | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  useEffect(() => {
    setValues(inputOf(template))
    setProblem(null)
  }, [template])

  const set = (patch: Partial<TemplateInput>) =>
    setValues((current) => ({ ...current, ...patch }))
  const setTask = (index: number, patch: Partial<TemplateInput['tasks'][0]>) =>
    set({
      tasks: values.tasks.map((task, at) =>
        at === index ? { ...task, ...patch } : task,
      ),
    })
  const setOutcome = (
    index: number,
    patch: Partial<TemplateInput['outcomes'][0]>,
  ) =>
    set({
      outcomes: values.outcomes.map((outcome, at) =>
        at === index ? { ...outcome, ...patch } : outcome,
      ),
    })

  const roles = data.roles.filter(
    (role) => !values.departmentId || role.departmentId === values.departmentId,
  )

  const save = async () => {
    const found = problemOf(values)
    setProblem(found)
    if (found) return
    setSaving('save')
    try {
      const input = {
        ...values,
        name: values.name.trim(),
        tasks: values.tasks.map((task) => ({
          ...task,
          title: task.title.trim(),
          description: task.description?.trim() || null,
        })),
        outcomes: values.outcomes.map((outcome) => ({
          ...outcome,
          title: outcome.title.trim(),
          measure: outcome.measure.trim(),
        })),
      }
      const saved = template
        ? await saveTemplate(organizationId, template.id, {
            ...input,
            version: template.version,
          })
        : await createTemplate(organizationId, input)
      await onSaved(saved)
      notify('success', 'Template saved')
    } catch (error) {
      notify('error', getErrorMessage(error, 'We could not save the template.'))
    } finally {
      setSaving(null)
    }
  }

  const duplicate = async () => {
    if (!template) return
    setSaving('duplicate')
    try {
      await onSaved(await duplicateTemplate(organizationId, template.id))
      notify('success', 'Template duplicated')
    } catch (error) {
      notify(
        'error',
        getErrorMessage(error, 'We could not duplicate the template.'),
      )
    } finally {
      setSaving(null)
    }
  }

  const indexed = values.outcomes.map((outcome, index) => ({
    ...outcome,
    index,
  }))

  return (
    <div className={styles.stack}>
      <PagePanel
        title={template?.name ?? 'New template'}
        hint={
          template
            ? `${usedFor(template)}${
                template.updatedByName
                  ? ` Last edited by ${template.updatedByName}.`
                  : ''
              }`
            : 'Choose who it is for, then add setup tasks and outcomes.'
        }
        action={
          <div className={styles.row}>
            {template && (
              <Button
                size="sm"
                variant="outline"
                loading={saving === 'duplicate'}
                disabled={!!saving}
                onClick={() => void duplicate()}>
                Duplicate
              </Button>
            )}
            <Button
              size="sm"
              variant="ink"
              loading={saving === 'save'}
              disabled={!!saving}
              onClick={() => void save()}>
              Save template
            </Button>
          </div>
        }>
        <div className={styles.stack}>
          {problem && (
            <p className={styles.small} role="alert">
              {problem}
            </p>
          )}
          <TextInput
            title="Name"
            name="templateName"
            label="Name"
            maxLength={120}
            value={values.name}
            onChange={(event) => set({ name: event.target.value })}
          />
          {!template?.isDefault && (
            <div className={styles.fields}>
              <Select
                label="Department"
                name="templateDepartment"
                options={[
                  { value: EVERYONE, label: 'Any department' },
                  ...data.departments.map((d) => ({
                    value: d.id,
                    label: d.name,
                  })),
                ]}
                value={values.departmentId ?? EVERYONE}
                onChange={(value) =>
                  set({ departmentId: value || null, jobRoleId: null })
                }
              />
              <Select
                label="Role"
                name="templateRole"
                options={[
                  { value: EVERYONE, label: 'Any role' },
                  ...roles.map((role) => ({
                    value: role.id,
                    label: role.title,
                  })),
                ]}
                value={values.jobRoleId ?? EVERYONE}
                onChange={(value) => set({ jobRoleId: value || null })}
              />
            </div>
          )}
        </div>
      </PagePanel>

      <PagePanel
        title="Setup tasks"
        hint="Things to get done in the first days. Due days count from the start date, where 0 is the first day.">
        <div className={styles.stack}>
          {values.tasks.length === 0 && (
            <p className={styles.muted}>No setup tasks yet.</p>
          )}
          {values.tasks.map((task, index) => (
            <div key={index} className={styles.taskRow}>
              <TextInput
                title="Task"
                name={`templateTask-${index}`}
                label="Task"
                maxLength={120}
                value={task.title}
                onChange={(event) =>
                  setTask(index, { title: event.target.value })
                }
              />
              <Select
                label="Owner"
                name={`templateOwner-${index}`}
                placeholder="Choose an owner"
                options={OWNER_OPTIONS}
                value={task.owner ?? ''}
                onChange={(value) =>
                  setTask(index, { owner: value as TaskOwner })
                }
              />
              <div className={styles.fields}>
                <Select
                  label="Type"
                  name={`templateType-${index}`}
                  options={TASK_TYPE_OPTIONS}
                  value={task.type}
                  onChange={(value) =>
                    setTask(index, { type: value as TaskType })
                  }
                />
                <TextInput
                  title="Due day"
                  name={`templateDue-${index}`}
                  label="Due day"
                  type="number"
                  value={task.dueDay}
                  onChange={(event) =>
                    setTask(index, { dueDay: Number(event.target.value) })
                  }
                />
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  set({ tasks: values.tasks.filter((_, at) => at !== index) })
                }>
                Remove
              </Button>
            </div>
          ))}
          {values.tasks.length < MAX_TASKS && (
            <div>
              <button
                type="button"
                className={styles.linkButton}
                onClick={() =>
                  set({
                    tasks: [
                      ...values.tasks,
                      { title: '', owner: null, type: 'other', dueDay: 0 },
                    ],
                  })
                }>
                + Add setup task
              </button>
            </div>
          )}
        </div>
      </PagePanel>

      <PagePanel
        title="Expected outcomes"
        hint="Three to six outcomes for the first 90 days. Each one says how the manager will know it was met.">
        <div className={styles.stack}>
          {groupByDueDay(indexed).map(({ dueDay, rows }) => (
            <section key={dueDay} className={styles.group}>
              <p className={styles.strong}>{dueDayLabel(dueDay)}</p>
              {rows.map((outcome) => (
                <div key={outcome.index} className={styles.card}>
                  <TextInput
                    title="Outcome"
                    name={`templateOutcome-${outcome.index}`}
                    label="Outcome"
                    maxLength={200}
                    value={outcome.title}
                    onChange={(event) =>
                      setOutcome(outcome.index, { title: event.target.value })
                    }
                  />
                  <TextInput
                    title="How you will know"
                    name={`templateMeasure-${outcome.index}`}
                    label="How you will know"
                    maxLength={300}
                    value={outcome.measure}
                    onChange={(event) =>
                      setOutcome(outcome.index, { measure: event.target.value })
                    }
                  />
                  <div className={styles.between}>
                    <Select
                      label="Due"
                      name={`templateOutcomeDue-${outcome.index}`}
                      options={OUTCOME_DAYS.map((day) => ({
                        value: String(day),
                        label: dueDayLabel(day),
                      }))}
                      value={String(outcome.dueDay)}
                      onChange={(value) =>
                        setOutcome(outcome.index, { dueDay: Number(value) })
                      }
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        set({
                          outcomes: values.outcomes.filter(
                            (_, at) => at !== outcome.index,
                          ),
                        })
                      }>
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </section>
          ))}
          {values.outcomes.length < MAX_OUTCOMES ? (
            <div>
              <button
                type="button"
                className={styles.linkButton}
                onClick={() =>
                  set({
                    outcomes: [
                      ...values.outcomes,
                      { title: '', measure: '', dueDay: 30 },
                    ],
                  })
                }>
                + Add outcome
              </button>
            </div>
          ) : (
            <p className={styles.small}>
              A template holds at most six outcomes.
            </p>
          )}
        </div>
      </PagePanel>
    </div>
  )
}

/** N1: the starting plan for each role, which managers adjust for each hire. */
export const OnboardingTemplates = () => {
  const { organizationId } = usePeopleAccess()
  const { data, isLoading, hasError, mutate } = useTemplates(organizationId)
  const [selected, setSelected] = useState<string | 'new' | null>(null)

  const templates = data?.templates ?? []
  const current =
    selected === 'new'
      ? null
      : templates.find((template) => template.id === selected) ??
        templates[0] ??
        null

  const onSaved = async (template: OnboardingTemplate) => {
    await mutate()
    setSelected(template.id)
  }

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Onboarding', to: peoplePaths.onboarding },
          { label: 'Onboarding templates' },
        ]}
      />
      <PageHero
        compact
        title="Onboarding templates"
        lead="A template is the starting plan for a role. Managers adjust it for each new hire."
        actions={
          <Button variant="ink" pill onClick={() => setSelected('new')}>
            New template
          </Button>
        }
      />
      {isLoading ? (
        <Spinner />
      ) : hasError || !data || !organizationId ? (
        <EmptyState
          title="We could not load the templates"
          description="Check your connection and try again."
          action={<Button onClick={() => void mutate()}>Try again</Button>}
        />
      ) : (
        <div className={styles.split}>
          <TemplateEditor
            key={selected === 'new' ? 'new' : current?.id ?? 'none'}
            organizationId={organizationId}
            template={current}
            data={data}
            onSaved={onSaved}
          />
          <PagePanel title="Templates">
            <div className={styles.tight}>
              {templates.map((template) => (
                <FilterChip
                  key={template.id}
                  active={selected !== 'new' && current?.id === template.id}
                  onClick={() => setSelected(template.id)}>
                  {template.name}
                  {template.isDefault ? ' (default)' : ''}:{' '}
                  {plural(template.tasks.length, 'setup task')},{' '}
                  {plural(template.outcomes.length, 'outcome')}
                </FilterChip>
              ))}
            </div>
          </PagePanel>
        </div>
      )}
    </PageShell>
  )
}
