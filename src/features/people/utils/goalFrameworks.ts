import type { PillTone } from '@/components/ui/Pill'

import {
  CycleGoalStatus,
  GoalFramework,
  GoalPerspective,
  GoalScope,
  TrackStatus,
} from '../goalTypes'

export interface FrameworkGuide {
  short: string
  name: string
  whatItIs: string
  whoItSuits: string
  example: string
  scoring: string
  notFor: string
}

/** PM-GOAL-15: the five parts of each template's plain-language explanation. */
export const FRAMEWORKS: Record<GoalFramework, FrameworkGuide> = {
  kpi: {
    short: 'KPI',
    name: 'Key performance indicators',
    whatItIs:
      'A measure with a target, checked regularly, such as monthly sales or tickets closed.',
    whoItSuits:
      'Stable roles where results can be counted, such as sales, support and operations.',
    example: 'Close ₦12,000,000 in new sales this quarter.',
    scoring:
      'Actual against target, as a percentage. Reaching the target scores 100%.',
    notFor: 'Roles where the work changes often or cannot be counted fairly.',
  },
  okr: {
    short: 'OKR',
    name: 'Objectives and key results',
    whatItIs:
      'One ambitious objective with two to five measurable key results.',
    whoItSuits:
      'Fast-changing teams that need to focus on a few priorities each quarter.',
    example:
      'Objective: make onboarding painless. Key results: cut setup time from 14 days to 5, and raise the onboarding score from 6 to 8.',
    scoring:
      'Each key result scored from 0 to 100% of the way from its start to its target. The objective is their average.',
    notFor:
      'Teams that need fixed, predictable targets, or managers who are new to setting goals.',
  },
  bsc: {
    short: 'BSC',
    name: 'Balanced Scorecard',
    whatItIs:
      'Goals grouped into four views of the business: financial, customer, internal process, and learning and growth.',
    whoItSuits:
      'Larger or established companies with a written strategy to balance.',
    example:
      'Customer view: raise customer satisfaction from 72% to 85% by the end of the year.',
    scoring:
      'Each goal against its target, then averaged within each view so that no view is forgotten.',
    notFor:
      'Small teams that have no written strategy, or that need quick, focused goals.',
  },
}

export const FRAMEWORK_ORDER: GoalFramework[] = ['kpi', 'okr', 'bsc']

export const frameworkOptions = FRAMEWORK_ORDER.map((framework) => ({
  value: framework,
  label: `${FRAMEWORKS[framework].short}, ${FRAMEWORKS[framework].name}`,
}))

export interface QuestionOption {
  value: string
  label: string
  chip: string
}

export interface FrameworkQuestion {
  key: string
  text: string
  label: string
  options: QuestionOption[]
}

/** PM-GOAL-16: the ten approved questions. The values match the server's answer keys. */
export const FRAMEWORK_QUESTIONS: FrameworkQuestion[] = [
  {
    key: 'organisationType',
    text: 'What type of organisation are you?',
    label: 'Organisation type',
    options: [
      { value: 'tech_startup', label: 'Tech start-up', chip: 'Tech start-up' },
      {
        value: 'startup_phase',
        label: 'Start-up phase',
        chip: 'Start-up phase',
      },
      {
        value: 'growth_stage',
        label: 'Growth-stage company',
        chip: 'Growth-stage company',
      },
      { value: 'legacy', label: 'Legacy company', chip: 'Legacy company' },
      {
        value: 'corporate',
        label: 'Corporate organisation',
        chip: 'Corporate organisation',
      },
      {
        value: 'group',
        label: 'Group of companies',
        chip: 'Group of companies',
      },
    ],
  },
  {
    key: 'employees',
    text: 'How many employees do you have?',
    label: 'Team size',
    options: [
      { value: '1_10', label: '1 to 10', chip: '1 to 10 employees' },
      { value: '11_50', label: '11 to 50', chip: '11 to 50 employees' },
      { value: '51_200', label: '51 to 200', chip: '51 to 200 employees' },
      {
        value: '201_1000',
        label: '201 to 1,000',
        chip: '201 to 1,000 employees',
      },
      {
        value: 'over_1000',
        label: 'More than 1,000',
        chip: 'More than 1,000 employees',
      },
    ],
  },
  {
    key: 'layers',
    text: 'How many layers of management do you have?',
    label: 'Management layers',
    options: [
      { value: '1_2', label: 'One or two', chip: '1 or 2 management layers' },
      {
        value: '3_4',
        label: 'Three or four',
        chip: '3 or 4 management layers',
      },
      {
        value: '5_plus',
        label: 'Five or more',
        chip: '5 or more management layers',
      },
    ],
  },
  {
    key: 'strategy',
    text: 'Do you have a written strategy that staff can see?',
    label: 'Written strategy',
    options: [
      {
        value: 'shared',
        label: 'Yes, and it is shared',
        chip: 'Written strategy, shared',
      },
      {
        value: 'not_written',
        label: 'Yes, but it is not written down',
        chip: 'Strategy not written down',
      },
      { value: 'none', label: 'No', chip: 'No written strategy' },
    ],
  },
  {
    key: 'priorityChange',
    text: 'How often do your priorities change?',
    label: 'How often priorities change',
    options: [
      {
        value: 'monthly_quarterly',
        label: 'Every month or quarter',
        chip: 'Priorities change often',
      },
      {
        value: 'yearly',
        label: 'Once a year',
        chip: 'Priorities change yearly',
      },
      { value: 'rarely', label: 'Rarely', chip: 'Priorities rarely change' },
    ],
  },
  {
    key: 'measurable',
    text: 'How easily can most roles be measured in numbers?',
    label: 'How roles are measured',
    options: [
      { value: 'numbers', label: 'Mostly numbers', chip: 'Mostly numbers' },
      { value: 'mix', label: 'A mix', chip: 'Numbers and judgement' },
      {
        value: 'judgement',
        label: 'Mostly judgement',
        chip: 'Mostly judgement',
      },
    ],
  },
  {
    key: 'need',
    text: 'What do you need performance management to do first?',
    label: 'What you want most',
    options: [
      {
        value: 'output',
        label: 'Track output and targets',
        chip: 'Track output and targets',
      },
      {
        value: 'align',
        label: 'Align teams to strategy',
        chip: 'Align teams to strategy',
      },
      {
        value: 'growth',
        label: 'Drive fast growth',
        chip: 'Drive fast growth',
      },
      {
        value: 'balance',
        label: 'Balance money, customers, processes and people',
        chip: 'Balance the whole business',
      },
    ],
  },
  {
    key: 'usedBefore',
    text: 'Has the company used a goal framework before?',
    label: 'Used before',
    options: [
      { value: 'none', label: 'No', chip: 'No framework before' },
      { value: 'kpi', label: 'KPIs', chip: 'Used KPIs' },
      { value: 'okr', label: 'OKRs', chip: 'Used OKRs' },
      {
        value: 'bsc',
        label: 'A Balanced Scorecard',
        chip: 'Used a Balanced Scorecard',
      },
      { value: 'mix', label: 'A mix', chip: 'Used a mix' },
    ],
  },
  {
    key: 'managerExperience',
    text: 'How experienced are your managers at setting goals?',
    label: 'Manager experience',
    options: [
      { value: 'new', label: 'New to it', chip: 'Managers new to goals' },
      {
        value: 'some',
        label: 'Some experience',
        chip: 'Managers with some experience',
      },
      {
        value: 'experienced',
        label: 'Experienced',
        chip: 'Experienced managers',
      },
    ],
  },
  {
    key: 'coverage',
    text: 'Is this cycle for the whole company or one department?',
    label: 'Who the cycle is for',
    options: [
      { value: 'company', label: 'Whole company', chip: 'Whole company' },
      { value: 'department', label: 'One department', chip: 'One department' },
    ],
  },
]

const optionFor = (key: string, value: string | undefined) =>
  FRAMEWORK_QUESTIONS.find((question) => question.key === key)?.options.find(
    (option) => option.value === value,
  )

export const answerChips = (answers: Record<string, string>): string[] =>
  FRAMEWORK_QUESTIONS.flatMap((question) => {
    const option = optionFor(question.key, answers[question.key])
    return option ? [option.chip] : []
  })

export const answersUsed = (
  answers: Record<string, string>,
  keys: string[],
): { label: string; answer: string }[] =>
  keys.flatMap((key) => {
    const question = FRAMEWORK_QUESTIONS.find((item) => item.key === key)
    const option = optionFor(key, answers[key])
    return question && option
      ? [{ label: question.label, answer: option.label }]
      : []
  })

export const SCOPE_LABELS: Record<GoalScope, string> = {
  company: 'Company',
  department: 'Department',
  team: 'Team',
  self: 'Personal',
}

export const PERSPECTIVE_LABELS: Record<GoalPerspective, string> = {
  financial: 'Financial',
  customer: 'Customer',
  internal_process: 'Internal process',
  learning_and_growth: 'Learning and growth',
}

export const PERSPECTIVE_ORDER: GoalPerspective[] = [
  'financial',
  'customer',
  'internal_process',
  'learning_and_growth',
]

export const GOAL_STATUS: Record<
  CycleGoalStatus,
  { label: string; tone: PillTone }
> = {
  draft: { label: 'Draft', tone: 'neutral' },
  submitted: { label: 'Waiting for approval', tone: 'warning' },
  returned: { label: 'Changes asked for', tone: 'danger' },
  approved: { label: 'Approved', tone: 'success' },
}

export const TRACK_STATUS: Record<
  TrackStatus,
  { label: string; tone: PillTone }
> = {
  on_track: { label: 'On track', tone: 'success' },
  at_risk: { label: 'At risk', tone: 'warning' },
  behind: { label: 'Behind', tone: 'danger' },
}

export const goalStatusPill = (goal: {
  status: CycleGoalStatus
  completedAt?: string | null
  track?: TrackStatus | null
}): { label: string; tone: PillTone } => {
  if (goal.completedAt) return { label: 'Complete', tone: 'success' }
  if (goal.status === 'approved' && goal.track) return TRACK_STATUS[goal.track]
  return GOAL_STATUS[goal.status]
}

export const formatNumber = (value: number, unit: string | null): string => {
  const text = Number.isInteger(value)
    ? value.toLocaleString('en-GB')
    : value.toLocaleString('en-GB', { maximumFractionDigits: 2 })
  if (!unit) return text
  if (unit === '%') return `${text}%`
  if (unit === '₦' || unit.toUpperCase() === 'NGN') return `₦${text}`
  return `${text} ${unit}`
}
