import type { PillTone } from '@/components/ui/Pill/Pill'

import type {
  CheckinRating,
  CheckinSlot,
  LineResult,
  ListStatus,
  NoteTag,
  OutcomeStatus,
  PlanOutcome,
  Recommendation,
  TaskType,
} from '../onboardingTypes'
import { type EndReason, END_REASONS } from '../types'
import { formatDateOnly } from './formatDate'

type Labelled = { label: string; tone: PillTone }

export const LIST_STATUS: Record<ListStatus, Labelled> = {
  not_sent: { label: 'Plan not sent', tone: 'neutral' },
  waiting: { label: 'Waiting', tone: 'brand' },
  on_track: { label: 'On track', tone: 'success' },
  at_risk: { label: 'At risk', tone: 'warning' },
  off_track: { label: 'Off track', tone: 'danger' },
}

export const OUTCOME_STATUS: Record<OutcomeStatus, Labelled> = {
  not_started: { label: 'Not started', tone: 'neutral' },
  on_track: { label: 'On track', tone: 'success' },
  at_risk: { label: 'At risk', tone: 'warning' },
  off_track: { label: 'Off track', tone: 'danger' },
  done: { label: 'Done', tone: 'success' },
}

export const OUTCOME_STATUS_OPTIONS = (
  Object.keys(OUTCOME_STATUS) as OutcomeStatus[]
).map((value) => ({ value, label: OUTCOME_STATUS[value].label }))

export const RATING: Record<CheckinRating, Labelled> = {
  above: { label: 'Above expectations', tone: 'success' },
  on_track: { label: 'On track', tone: 'success' },
  needs_work: { label: 'Needs work', tone: 'warning' },
  below: { label: 'Below expectations', tone: 'danger' },
}

export const RATING_OPTIONS = (Object.keys(RATING) as CheckinRating[]).map(
  (value) => ({ value, label: RATING[value].label }),
)

export const RESULT: Record<LineResult, Labelled> = {
  met: { label: 'Met', tone: 'success' },
  partly: { label: 'Partly met', tone: 'warning' },
  not_yet: { label: 'Not yet', tone: 'danger' },
}

export const RESULT_OPTIONS = (Object.keys(RESULT) as LineResult[]).map(
  (value) => ({ value, label: RESULT[value].label }),
)

export const RECOMMENDATION_OPTIONS: Array<{
  value: Recommendation
  label: string
}> = [
  { value: 'confirm', label: 'Confirm' },
  { value: 'extend', label: 'Extend for 30 days' },
  { value: 'not_confirmed', label: 'Not confirmed' },
]

export const NOTE_TAGS: Record<NoteTag, Labelled> = {
  progress: { label: 'Progress', tone: 'success' },
  challenge: { label: 'Challenge', tone: 'warning' },
  need_help: { label: 'Need help', tone: 'danger' },
}

export const NOTE_TAG_OPTIONS = (Object.keys(NOTE_TAGS) as NoteTag[]).map(
  (value) => ({ value, label: NOTE_TAGS[value].label }),
)

export const TASK_TYPE_OPTIONS: Array<{ value: TaskType; label: string }> = [
  { value: 'sign', label: 'Sign a document' },
  { value: 'upload', label: 'Upload a file' },
  { value: 'access', label: 'Get access' },
  { value: 'read', label: 'Read something' },
  { value: 'meet', label: 'Meet someone' },
  { value: 'other', label: 'Other' },
]

const ONBOARDING_REASON_VALUES: EndReason[] = [
  'outcomes_not_met',
  'role_changed',
  'conduct',
  'business_reason',
  'other',
]

/** ON-END-03: the reasons offered while the hire is inside their first 90 days. */
export const ONBOARDING_END_REASONS = END_REASONS.filter((reason) =>
  ONBOARDING_REASON_VALUES.includes(reason.value),
)

/** Day 1 is the start date; due days 30, 60 and 90 group the outcomes. */
export const dueDayLabel = (dueDay: number) => `By day ${dueDay}`

export const reviewName = (day: number) =>
  day <= 7 ? `Day ${day} check-in` : `Day ${day} review`

export const slotLine = (slot: CheckinSlot) => {
  if (slot.status === 'done') return 'Done'
  if (slot.status === 'overdue')
    return `Overdue since ${formatDateOnly(slot.dueOn)}`
  return `Due ${formatDateOnly(slot.dueOn)}`
}

export const slotTone = (slot: CheckinSlot): PillTone =>
  slot.status === 'done'
    ? 'success'
    : slot.status === 'overdue'
    ? 'danger'
    : slot.status === 'due'
    ? 'warning'
    : 'neutral'

/** What the hire has answered on the wording they were last sent. */
export const answerOf = (outcome: PlanOutcome) => {
  if (!outcome.current || !outcome.answer) return null
  return outcome.answer.versionId === outcome.current.id
    ? outcome.answer.answer
    : null
}

export const answerPill = (outcome: PlanOutcome): Labelled => {
  const answer = answerOf(outcome)
  if (answer === 'understood') return { label: 'Understood', tone: 'success' }
  if (answer === 'clarity') return { label: 'I need clarity', tone: 'warning' }
  return { label: 'Waiting', tone: 'neutral' }
}

export const daysSince = (iso: string, today = new Date()) =>
  Math.max(
    0,
    Math.floor((today.getTime() - new Date(iso).getTime()) / 86_400_000),
  )

/** Outcomes grouped by the day they fall due, in order. */
export const groupByDueDay = <T extends { dueDay: number }>(items: T[]) => {
  const groups = new Map<number, T[]>()
  for (const item of [...items].sort((a, b) => a.dueDay - b.dueDay)) {
    groups.set(item.dueDay, [...(groups.get(item.dueDay) ?? []), item])
  }
  return [...groups.entries()].map(([dueDay, rows]) => ({ dueDay, rows }))
}
