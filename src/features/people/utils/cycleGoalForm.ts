import {
  CycleGoal,
  CycleGoalDraft,
  GoalFramework,
  GoalPerspective,
  GoalScope,
  GoalSuggestion,
} from '../goalTypes'

export const MIN_KEY_RESULTS = 2
export const MAX_KEY_RESULTS = 5

export interface ResultRow {
  key: string
  id: string | null
  title: string
  measure: string
  unit: string
  start: string
  target: string
  weight: string
  /** A connected tool's provider, or empty when the number is entered by hand. */
  source: string
  sourceConfig: Record<string, string>
}

export interface GoalFormState {
  scope: GoalScope
  title: string
  description: string
  perspective: GoalPerspective | null
  initiative: string
  results: ResultRow[]
  parentGoalId: string | null
  companyPriorityId: string | null
  dueOn: string
  reportFrequency: 'daily' | 'weekly' | 'monthly' | null
  isPrivate: boolean
  companyValues: string[]
  rollUp: boolean
}

let rowCounter = 0

export const emptyRow = (): ResultRow => {
  rowCounter += 1
  return {
    key: `row-${rowCounter}`,
    id: null,
    title: '',
    measure: '',
    unit: '',
    start: '',
    target: '',
    weight: '',
    source: '',
    sourceConfig: {},
  }
}

const rowsFor = (framework: GoalFramework) =>
  framework === 'okr'
    ? Array.from({ length: MIN_KEY_RESULTS }, emptyRow)
    : [emptyRow()]

export const emptyGoalForm = (
  framework: GoalFramework,
  scope: GoalScope,
): GoalFormState => ({
  scope,
  title: '',
  description: '',
  perspective: framework === 'bsc' ? 'financial' : null,
  initiative: '',
  results: rowsFor(framework),
  parentGoalId: null,
  companyPriorityId: null,
  dueOn: '',
  reportFrequency: null,
  isPrivate: false,
  companyValues: [],
  rollUp: false,
})

const text = (value: number) => String(value)

export const formFromGoal = (goal: CycleGoal): GoalFormState => ({
  scope: goal.scope,
  title: goal.title,
  description: goal.description ?? '',
  perspective: goal.perspective,
  initiative: goal.initiative ?? '',
  results: goal.measures.map((measure) => ({
    ...emptyRow(),
    id: measure.id,
    title: measure.title,
    measure: measure.measure ?? '',
    unit: measure.unit ?? '',
    start: text(measure.startValue),
    target: text(measure.targetValue),
    weight: measure.weight === null ? '' : text(measure.weight),
    source: measure.source === 'connected' ? measure.sourceProvider ?? '' : '',
    sourceConfig: measure.sourceConfig ?? {},
  })),
  parentGoalId: goal.parentGoal?.id ?? null,
  companyPriorityId: goal.companyPriority?.id ?? null,
  dueOn: goal.dueOn,
  reportFrequency: goal.reportFrequency,
  isPrivate: goal.visibility === 'private',
  companyValues: goal.companyValues,
  rollUp: goal.rollUp,
})

export const formFromSuggestion = (
  framework: GoalFramework,
  scope: GoalScope,
  suggestion: GoalSuggestion,
): GoalFormState => ({
  ...emptyGoalForm(framework, scope),
  title: suggestion.title,
  perspective: suggestion.perspective,
  companyPriorityId: suggestion.source.companyPriorityId,
  results: suggestion.keyResults.map((result) => ({
    ...emptyRow(),
    title: result.title,
    measure: result.measure ?? '',
    unit: result.unit ?? '',
    start: text(result.startValue),
    target: text(result.targetValue),
  })),
})

const toNumber = (value: string): number | null => {
  const trimmed = value.trim().replace(/,/g, '')
  if (!trimmed) return null
  const number = Number(trimmed)
  return Number.isFinite(number) ? number : null
}

/** The same rules the server applies, so most mistakes are caught before sending. */
export const goalFormProblem = (
  framework: GoalFramework,
  form: GoalFormState,
): string | null => {
  if (!form.title.trim()) {
    return framework === 'kpi'
      ? 'Give the goal a title.'
      : 'Write the objective.'
  }
  if (framework === 'bsc' && !form.perspective) {
    return 'Choose the perspective this goal belongs to.'
  }
  const rows = form.results
  if (framework === 'okr') {
    if (rows.length < MIN_KEY_RESULTS || rows.length > MAX_KEY_RESULTS) {
      return `An objective needs ${MIN_KEY_RESULTS} to ${MAX_KEY_RESULTS} key results.`
    }
    if (rows.some((row) => !row.title.trim())) {
      return 'Describe every key result.'
    }
  } else if (!rows[0]?.measure.trim()) {
    return 'Say what is measured.'
  }
  for (const row of rows) {
    const start = toNumber(row.start)
    const target = toNumber(row.target)
    if (start === null || target === null) {
      return 'Enter a start value and a target as numbers.'
    }
    if (start === target) {
      return 'The target must be different from the start value.'
    }
  }
  const weights = rows.map((row) => row.weight.trim())
  if (weights.some(Boolean)) {
    if (weights.some((weight) => !weight)) {
      return 'Give every key result a weight, or leave all of them empty.'
    }
    const numbers = weights.map(toNumber)
    if (
      numbers.some((weight) => weight === null || weight <= 0 || weight > 100)
    ) {
      return 'Each weight must be more than 0 and at most 100.'
    }
    const total = numbers.reduce<number>(
      (sum, weight) => sum + (weight ?? 0),
      0,
    )
    if (Math.abs(total - 100) > 0.001) {
      return `The weights add up to ${total}%. They must add up to 100%.`
    }
  }
  return null
}

export const weightTotal = (form: GoalFormState): number =>
  form.results.reduce((sum, row) => sum + (toNumber(row.weight) ?? 0), 0)

export const draftFromForm = (
  framework: GoalFramework,
  form: GoalFormState,
): CycleGoalDraft => {
  const title = form.title.trim()
  return {
    scope: form.scope,
    title,
    description: form.description.trim() || null,
    perspective: framework === 'bsc' ? form.perspective : null,
    initiative: framework === 'bsc' ? form.initiative.trim() || null : null,
    keyResults: form.results.map((row) => {
      const measure = row.measure.trim() || null
      return {
        id: row.id,
        title:
          framework === 'okr'
            ? row.title.trim()
            : (row.title.trim() || measure || title).slice(0, 200),
        measure,
        unit: row.unit.trim() || null,
        startValue: toNumber(row.start) ?? 0,
        targetValue: toNumber(row.target) ?? 0,
        weight: toNumber(row.weight),
        connection: row.source
          ? { provider: row.source, config: row.sourceConfig }
          : null,
      }
    }),
    parentGoalId: form.parentGoalId,
    companyPriorityId: form.companyPriorityId,
    dueOn: form.dueOn || null,
    reportFrequency: form.reportFrequency,
    visibility: form.isPrivate ? 'private' : 'public',
    companyValues: form.companyValues,
    rollUp: form.rollUp,
  }
}

/** "82 of 95" for a number that grows towards its target, "3 days now" or "94 percent now" otherwise. */
export const measureNow = (measure: {
  currentValue: number
  startValue: number
  targetValue: number
  unit: string | null
}): string => {
  const unit = measure.unit?.trim() || null
  const value = Number.isInteger(measure.currentValue)
    ? measure.currentValue.toLocaleString('en-GB')
    : measure.currentValue.toLocaleString('en-GB', { maximumFractionDigits: 2 })
  const percent = unit === '%' || unit?.toLowerCase() === 'percent'
  if (measure.targetValue > measure.startValue && !percent) {
    return `${value} of ${measure.targetValue.toLocaleString('en-GB')}${
      unit ? ` ${unit}` : ''
    }`
  }
  return `${unit === '%' ? `${value}%` : unit ? `${value} ${unit}` : value} now`
}
