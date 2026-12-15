import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { Alert } from '@/components/feedback/Alert'
import { MultiSelect, Select } from '@/components/forms/Select'
import { TextInput } from '@/components/forms/TextInput'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import { StepRail } from '@/components/ui/StepRail'
import { useDepartmentList } from '@/features/organizations/hooks/useCompanyDetails'
import {
  CycleInput,
  FrameworkRecommendation,
  GoalCycle,
  GoalFramework,
} from '@/features/people/goalTypes'
import { useGoalCycle } from '@/features/people/hooks/useGoals'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { peoplePaths } from '@/features/people/paths'
import {
  createGoalCycle,
  startGoalCycle,
  updateGoalCycle,
} from '@/features/people/services/goalService'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import {
  answerChips,
  FRAMEWORK_ORDER,
  frameworkOptions,
  FRAMEWORKS,
} from '@/features/people/utils/goalFrameworks'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import { FrameworkQuestions } from './FrameworkQuestions'
import styles from './Goals.module.scss'
import { RecommendationDialog } from './RecommendationDialog'

const STEPS = [
  { title: 'Cycle details', description: '' },
  { title: 'Choose framework', description: '' },
  { title: 'Review and start', description: '' },
]

const WHOLE = 'whole'
const CHOSEN = 'chosen'

interface Form {
  name: string
  startsOn: string
  endsOn: string
  wholeCompany: boolean
  departmentIds: string[]
  framework: GoalFramework | null
  overrides: { key: string; departmentId: string; framework: GoalFramework }[]
  recommendation: FrameworkRecommendation | null
}

const EMPTY: Form = {
  name: '',
  startsOn: '',
  endsOn: '',
  wholeCompany: true,
  departmentIds: [],
  framework: null,
  overrides: [],
  recommendation: null,
}

const formOf = (cycle: GoalCycle): Form => ({
  name: cycle.name,
  startsOn: cycle.startsOn,
  endsOn: cycle.endsOn,
  wholeCompany: cycle.wholeCompany,
  departmentIds: cycle.departments.map((department) => department.id),
  framework: cycle.framework,
  overrides: cycle.overrides.map((override) => ({
    key: override.departmentId,
    departmentId: override.departmentId,
    framework: override.framework,
  })),
  recommendation: cycle.recommendation,
})

const detailsProblem = (form: Form): string | null => {
  if (!form.name.trim()) return 'Give the cycle a name.'
  if (!form.startsOn || !form.endsOn)
    return 'Choose when the cycle starts and ends.'
  if (form.endsOn < form.startsOn) return 'The cycle must end after it starts.'
  if (!form.wholeCompany && form.departmentIds.length === 0) {
    return 'Choose the departments the cycle applies to.'
  }
  return null
}

const FrameworkCard: React.FC<{
  framework: GoalFramework
  selected: boolean
  recommended: boolean
  onChoose: () => void
}> = ({ framework, selected, recommended, onChoose }) => {
  const guide = FRAMEWORKS[framework]
  const parts = [
    ['What it is', guide.whatItIs],
    ['Who it suits', guide.whoItSuits],
    ['Worked example', guide.example],
    ['How it is scored', guide.scoring],
    ['When not to use it', guide.notFor],
  ]
  return (
    <article
      className={
        selected ? `${styles.card} ${styles.cardSelected}` : styles.card
      }
      aria-label={guide.name}>
      <header className={styles.cardHead}>
        <span className={styles.cardTitle}>{guide.short}</span>
        {recommended && (
          <Pill tone="violet" size="sm">
            Recommended
          </Pill>
        )}
      </header>
      <span className={styles.muted}>{guide.name}</span>
      <dl className={styles.parts}>
        {parts.map(([label, text]) => (
          <div key={label}>
            <dt className={styles.label}>{label}</dt>
            <dd className={styles.body}>{text}</dd>
          </div>
        ))}
      </dl>
      {selected ? (
        <Pill tone="success">Selected: {guide.short}</Pill>
      ) : (
        <Button variant="outline" onClick={onChoose}>
          Choose {guide.short}
        </Button>
      )}
    </article>
  )
}

/** PMS-06: a cycle's dates, its one template, who it applies to, then a review before it starts. */
export const CycleSetup = () => {
  const navigate = useNavigate()
  const { cycleId } = useParams<{ cycleId: string }>()
  const { organizationId } = usePeopleAccess()
  const {
    cycle: loaded,
    isLoading,
    hasError,
  } = useGoalCycle(organizationId, cycleId ?? null)
  const { departments } = useDepartmentList(organizationId ?? '')
  const [form, setForm] = useState<Form>(EMPTY)
  const [saved, setSaved] = useState<GoalCycle | null>(null)
  const [step, setStep] = useState(0)
  const [problem, setProblem] = useState<string | null>(null)
  const [clash, setClash] = useState<string | null>(null)
  const [busy, setBusy] = useState<'draft' | 'start' | null>(null)
  const [asking, setAsking] = useState(false)
  const [offered, setOffered] = useState<FrameworkRecommendation | null>(null)
  const extraRows = React.useRef(0)

  useEffect(() => {
    if (loaded) {
      setForm(formOf(loaded))
      setSaved(loaded)
    }
  }, [loaded])

  const set = (patch: Partial<Form>) => {
    setForm((current) => ({ ...current, ...patch }))
    setProblem(null)
  }

  const departmentName = (id: string) =>
    departments.find((department) => department.id === id)?.name ?? 'Department'

  const appliesTo = form.wholeCompany
    ? 'Whole company'
    : form.departmentIds.map(departmentName).join(', ') || 'No departments yet'

  const input = (): CycleInput => ({
    name: form.name.trim(),
    startsOn: form.startsOn,
    endsOn: form.endsOn,
    framework: form.framework!,
    wholeCompany: form.wholeCompany,
    departmentIds: form.wholeCompany ? [] : form.departmentIds,
    overrides: form.overrides
      .filter((override) => override.departmentId)
      .map(({ departmentId, framework }) => ({ departmentId, framework })),
    answers: form.recommendation?.answers ?? null,
  })

  const save = async (): Promise<GoalCycle | null> => {
    if (!organizationId) return null
    const missing =
      detailsProblem(form) ??
      (form.framework ? null : 'Choose a framework before you save the draft.')
    if (missing) {
      setProblem(missing)
      return null
    }
    setClash(null)
    try {
      const next = saved
        ? await updateGoalCycle(organizationId, saved.id, {
            ...input(),
            version: saved.version,
          })
        : await createGoalCycle(organizationId, input())
      setSaved(next)
      if (!saved) {
        navigate(peoplePaths.editGoalCycle(next.id), { replace: true })
      }
      return next
    } catch (err) {
      const message = getErrorMessage(err, 'We could not save the cycle.')
      if (message.startsWith('This cycle was not saved')) {
        setClash(message)
      } else {
        notify('error', message)
      }
      return null
    }
  }

  const saveDraft = async () => {
    setBusy('draft')
    if (await save()) notify('success', 'Draft saved.')
    setBusy(null)
  }

  const start = async () => {
    if (!organizationId) return
    setBusy('start')
    const draft = await save()
    if (draft) {
      try {
        const started = await startGoalCycle(
          organizationId,
          draft.id,
          draft.version,
        )
        notify('success', `${started.name} has started.`)
        navigate(peoplePaths.goalCycles)
      } catch (err) {
        notify('error', getErrorMessage(err, 'We could not start the cycle.'))
      }
    }
    setBusy(null)
  }

  const next = () => {
    const missing =
      step === 0
        ? detailsProblem(form)
        : form.framework
        ? null
        : 'Choose the template everyone in this cycle will use.'
    if (missing) {
      setProblem(missing)
      return
    }
    setStep((current) => current + 1)
  }

  const addOverride = () => {
    extraRows.current += 1
    set({
      overrides: [
        ...form.overrides,
        {
          key: `new-${extraRows.current}`,
          departmentId: '',
          framework: form.framework === 'kpi' ? 'okr' : 'kpi',
        },
      ],
    })
  }

  const changeOverride = (
    key: string,
    patch: Partial<Form['overrides'][number]>,
  ) =>
    set({
      overrides: form.overrides.map((override) =>
        override.key === key ? { ...override, ...patch } : override,
      ),
    })

  const coveredDepartments = form.wholeCompany
    ? departments
    : departments.filter((department) =>
        form.departmentIds.includes(department.id),
      )

  if (cycleId && isLoading) {
    return (
      <PageShell wide>
        <Spinner />
      </PageShell>
    )
  }

  if (cycleId && (hasError || (loaded && loaded.status !== 'draft'))) {
    return (
      <PageShell wide>
        <EmptyState
          title={
            hasError
              ? 'We could not load this cycle'
              : 'This cycle has already started'
          }
          description={
            hasError
              ? 'Check your connection and try again.'
              : 'A running cycle keeps its template. Copy it into a new cycle when it finishes.'
          }
          action={
            <Button onClick={() => navigate(peoplePaths.goalCycles)}>
              Back to goal cycles
            </Button>
          }
        />
      </PageShell>
    )
  }

  const recommendation = form.recommendation
  const summary = (
    <PagePanel title="Cycle details">
      <dl className={styles.answerList}>
        {[
          ['Cycle name', form.name || 'Not named yet'],
          ['Starts', formatDateOnly(form.startsOn)],
          ['Ends', formatDateOnly(form.endsOn)],
          ['Applies to', appliesTo],
        ].map(([label, value]) => (
          <div key={label} className={styles.answerRow}>
            <dt className={styles.muted}>{label}</dt>
            <dd className={styles.strong}>{value}</dd>
          </div>
        ))}
      </dl>
      {step > 0 && (
        <Button variant="ghost" size="sm" onClick={() => setStep(0)}>
          Change details
        </Button>
      )}
    </PagePanel>
  )

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Goal cycles', to: peoplePaths.goalCycles },
          { label: saved ? saved.name : 'New cycle' },
        ]}
      />
      <PageHero
        compact
        title="Set up a goal cycle"
        lead="Choose the framework everyone in the cycle will use for their goals."
        actions={
          <Button
            variant="outline"
            loading={busy === 'draft'}
            disabled={busy !== null}
            onClick={() => void saveDraft()}>
            Save draft
          </Button>
        }
      />
      {clash && (
        <Alert variant="error" title="The cycle overlaps another cycle">
          {clash}
        </Alert>
      )}
      <StepRail label="Goal cycle steps" steps={STEPS} current={step} />
      {problem && <Alert variant="warning">{problem}</Alert>}

      {step === 0 && (
        <PagePanel title="Cycle details">
          <div className={styles.form}>
            <TextInput
              title="Cycle name"
              label="Cycle name"
              name="cycle-name"
              value={form.name}
              maxLength={80}
              placeholder="For example, Q1 2027"
              onChange={(event) => set({ name: event.target.value })}
            />
            <div className={styles.twoColumns}>
              <TextInput
                title="Starts"
                label="Starts"
                name="cycle-starts"
                type="date"
                value={form.startsOn}
                onChange={(event) => set({ startsOn: event.target.value })}
              />
              <TextInput
                title="Ends"
                label="Ends"
                name="cycle-ends"
                type="date"
                value={form.endsOn}
                onChange={(event) => set({ endsOn: event.target.value })}
              />
            </div>
            <Select
              label="Applies to"
              name="cycle-applies"
              options={[
                { value: WHOLE, label: 'Whole company' },
                { value: CHOSEN, label: 'Chosen departments' },
              ]}
              value={form.wholeCompany ? WHOLE : CHOSEN}
              onChange={(value) => set({ wholeCompany: value === WHOLE })}
            />
            {!form.wholeCompany && (
              <MultiSelect
                label="Departments"
                name="cycle-departments"
                placeholder="Choose departments"
                searchable
                options={departments.map((department) => ({
                  value: department.id,
                  label: department.name,
                }))}
                value={form.departmentIds}
                onChange={(value) => set({ departmentIds: value })}
              />
            )}
          </div>
          <div className={styles.footer}>
            <Button
              variant="outline"
              onClick={() => navigate(peoplePaths.goalCycles)}>
              Cancel
            </Button>
            <Button variant="ink" pill onClick={next}>
              Continue to framework
            </Button>
          </div>
        </PagePanel>
      )}

      {step === 1 && (
        <div className={styles.setupLayout}>
          {summary}
          <div className={styles.stack}>
            {recommendation ? (
              <PagePanel
                title={`Our recommendation: ${
                  FRAMEWORKS[recommendation.framework].short
                }`}
                action={
                  <Pill tone="violet" size="sm">
                    AI-generated
                  </Pill>
                }>
                <p className={styles.body}>{recommendation.reason}</p>
                <div className={styles.chips}>
                  {answerChips(recommendation.answers).map((chip) => (
                    <Pill key={chip} tone="neutral" size="sm">
                      {chip}
                    </Pill>
                  ))}
                </div>
                <p className={styles.muted}>
                  The recommendation is a suggestion. You can choose any
                  template.
                </p>
                <div className={styles.actions}>
                  <Button variant="ghost" onClick={() => setAsking(true)}>
                    Change my answers
                  </Button>
                  {form.framework !== recommendation.framework && (
                    <Button
                      variant="outline"
                      onClick={() =>
                        set({ framework: recommendation.framework })
                      }>
                      Use {FRAMEWORKS[recommendation.framework].short}
                    </Button>
                  )}
                </div>
              </PagePanel>
            ) : (
              <PagePanel title="Not sure which template to choose?">
                <p className={styles.body}>
                  Answer ten short questions about your company and AuxHR will
                  recommend a template, with the reason.
                </p>
                <Button variant="outline" onClick={() => setAsking(true)}>
                  Help me choose
                </Button>
              </PagePanel>
            )}
            <div className={styles.cards}>
              {FRAMEWORK_ORDER.map((framework) => (
                <FrameworkCard
                  key={framework}
                  framework={framework}
                  selected={form.framework === framework}
                  recommended={recommendation?.framework === framework}
                  onChoose={() => set({ framework })}
                />
              ))}
            </div>
            <PagePanel
              title="Different template for one department"
              hint="Optional. A department can use a different template from the rest of the cycle.">
              {form.overrides.length > 0 && (
                <ul className={styles.overrides}>
                  {form.overrides.map((override) => (
                    <li key={override.key} className={styles.override}>
                      <Select
                        label="Department"
                        name={`override-department-${override.key}`}
                        placeholder="Choose a department"
                        options={coveredDepartments
                          .filter(
                            (department) =>
                              department.id === override.departmentId ||
                              !form.overrides.some(
                                (other) => other.departmentId === department.id,
                              ),
                          )
                          .map((department) => ({
                            value: department.id,
                            label: department.name,
                          }))}
                        value={override.departmentId || null}
                        onChange={(value) =>
                          changeOverride(override.key, { departmentId: value })
                        }
                      />
                      <span className={styles.muted}>uses</span>
                      <Select
                        label="Template"
                        name={`override-framework-${override.key}`}
                        options={frameworkOptions}
                        value={override.framework}
                        onChange={(value) =>
                          changeOverride(override.key, {
                            framework: value as GoalFramework,
                          })
                        }
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          set({
                            overrides: form.overrides.filter(
                              (other) => other.key !== override.key,
                            ),
                          })
                        }>
                        Remove
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              <Button
                variant="ghost"
                size="sm"
                disabled={form.overrides.length >= coveredDepartments.length}
                onClick={addOverride}>
                + Add department
              </Button>
            </PagePanel>
            <div className={styles.footer}>
              <Button variant="outline" onClick={() => setStep(0)}>
                Back
              </Button>
              <Button variant="ink" pill onClick={next}>
                Continue to review
              </Button>
            </div>
          </div>
        </div>
      )}

      {step === 2 && form.framework && (
        <div className={styles.setupLayout}>
          {summary}
          <PagePanel title="Review and start">
            <dl className={styles.answerList}>
              <div className={styles.answerRow}>
                <dt className={styles.muted}>Template</dt>
                <dd className={styles.strong}>
                  {FRAMEWORKS[form.framework].short},{' '}
                  {FRAMEWORKS[form.framework].name}
                </dd>
              </div>
              {form.overrides
                .filter((override) => override.departmentId)
                .map((override) => (
                  <div key={override.key} className={styles.answerRow}>
                    <dt className={styles.muted}>
                      {departmentName(override.departmentId)}
                    </dt>
                    <dd className={styles.strong}>
                      Uses {FRAMEWORKS[override.framework].short}
                    </dd>
                  </div>
                ))}
              <div className={styles.answerRow}>
                <dt className={styles.muted}>Goal scope</dt>
                <dd className={styles.strong}>
                  Each person sets goals at the scope of their level, from the
                  level ladder.
                </dd>
              </div>
            </dl>
            <Alert variant="info">
              When the cycle starts, everyone it covers can propose goals, and
              the template can no longer change.
            </Alert>
            <div className={styles.footer}>
              <Button variant="outline" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button
                variant="ink"
                pill
                loading={busy === 'start'}
                disabled={busy !== null}
                onClick={() => void start()}>
                Start cycle
              </Button>
            </div>
          </PagePanel>
        </div>
      )}

      {organizationId && (
        <FrameworkQuestions
          open={asking}
          organizationId={organizationId}
          initial={recommendation?.answers ?? null}
          onClose={() => setAsking(false)}
          onRecommended={(result) => {
            setAsking(false)
            set({ recommendation: result })
            setOffered(result)
          }}
        />
      )}
      <RecommendationDialog
        recommendation={offered}
        onClose={() => setOffered(null)}
        onUse={() => {
          if (offered) set({ framework: offered.framework })
          setOffered(null)
        }}
      />
    </PageShell>
  )
}
