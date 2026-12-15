import type { ChecklistTask, EndReason } from './types'

export type TaskType = 'sign' | 'upload' | 'access' | 'read' | 'meet' | 'other'
export type PlanState = 'not_sent' | 'awaiting' | 'active' | 'closed'
export type ListStatus =
  | 'not_sent'
  | 'waiting'
  | 'on_track'
  | 'at_risk'
  | 'off_track'
export type OutcomeStatus =
  | 'not_started'
  | 'on_track'
  | 'at_risk'
  | 'off_track'
  | 'done'
export type NoteTag = 'progress' | 'challenge' | 'need_help'
export type CheckinRating = 'above' | 'on_track' | 'needs_work' | 'below'
export type LineResult = 'met' | 'partly' | 'not_yet'
export type Recommendation = 'confirm' | 'extend' | 'not_confirmed'
export type VersionKind =
  | 'initial'
  | 'changed'
  | 'added'
  | 'withdrawn'
  | 'extended'
export type ListFilter = 'all' | 'attention' | 'at_risk' | 'not_sent'

export interface TemplateTask {
  title: string
  description?: string | null
  owner: ChecklistTask['owner']
  type: TaskType
  dueDay: number
}

export interface TemplateOutcome {
  title: string
  measure: string
  dueDay: number
}

export interface TemplateInput {
  name: string
  departmentId: string | null
  jobRoleId: string | null
  tasks: TemplateTask[]
  outcomes: TemplateOutcome[]
}

export interface OnboardingTemplate extends TemplateInput {
  id: string
  isDefault: boolean
  departmentName: string | null
  jobRoleTitle: string | null
  version: number
  updatedByName: string | null
  updatedAt: string
}

export interface TemplateList {
  templates: OnboardingTemplate[]
  departments: Array<{ id: string; name: string }>
  roles: Array<{ id: string; title: string; departmentId: string | null }>
}

export interface OutcomeVersion {
  id: string
  version: number
  planVersion: number
  kind: VersionKind
  title: string
  measure: string
  dueDay: number
  reason: string | null
  authorName: string
  createdAt: string
}

export interface OutcomeAnswer {
  answer: 'understood' | 'clarity'
  note: string | null
  at: string
  versionId: string
}

export interface PlanNote {
  id: string
  outcomeId: string | null
  authorName: string
  authorRole: 'talent' | 'manager' | 'hr'
  tag: NoteTag | null
  text: string
  editedAt: string | null
  createdAt: string
  mine: boolean
  replies: PlanNote[]
}

export interface PlanOutcome {
  id: string
  position: number
  title: string
  measure: string
  dueDay: number
  dueOn: string
  withdrawnAt: string | null
  status: OutcomeStatus
  proposedStatus: OutcomeStatus | null
  proposedAt: string | null
  statusNote: string | null
  statusByName: string | null
  statusAt: string | null
  current: OutcomeVersion | null
  answer: OutcomeAnswer | null
  inForce: (OutcomeVersion & { confirmedAt: string }) | null
  versions: OutcomeVersion[]
  notes: PlanNote[]
}

export interface CheckinLine {
  outcomeId: string
  versionId: string
  title: string
  result: LineResult
  note: string
}

export interface CheckinSlot {
  day: number
  dueOn: string
  status: 'done' | 'overdue' | 'due' | 'upcoming'
  id: string | null
  hasDraft: boolean
  rating: CheckinRating | null
  sharedAt: string | null
  authorName: string | null
  writtenAsHr: boolean
  review: {
    lines: CheckinLine[]
    wentWell: string
    toImprove: string
    support: string
    recommendation: Recommendation | null
    recommendationReason: string | null
    reply: string | null
    knowsExpectations: boolean | null
    repliedAt: string | null
  } | null
}

type Wording = Pick<OutcomeVersion, 'title' | 'measure' | 'dueDay'>

export interface PlanChange {
  outcomeId: string
  kind: VersionKind
  versionId: string
  before: Wording | null
  after: Wording
  answer: OutcomeAnswer | null
}

export interface PlanVersion {
  planVersion: number
  createdAt: string
  authorName: string
  reason: string | null
  changes: PlanChange[]
  confirmed: boolean
  confirmedAt: string | null
}

export interface PlanCounts {
  outcomes: number
  confirmed: number
  answered: number
  questionsWaiting: number
  changes: number
}

export interface Flag {
  rule: string
  severity: 'at_risk' | 'off_track'
  text: string
  entries: Array<{ label: string; date: string | null }>
}

export interface OnboardingPlan {
  id: string
  staffId: string
  staffName: string
  jobTitle: string
  startDate: string
  endDate: string
  day: number
  lengthDays: number
  state: PlanState
  version: number
  editVersion: number
  sentAt: string | null
  sentByName: string | null
  managerName: string | null
  template: { id: string | null; name: string; version: number | null } | null
  decision: Recommendation | null
  closedAt: string | null
  outcomes: PlanOutcome[]
  planNotes: PlanNote[]
  checkins: CheckinSlot[]
  versions: PlanVersion[]
  counts: PlanCounts
  tasks: Array<ChecklistTask & { type: TaskType | null; dueDay: number | null }>
  flags: Flag[]
}

export interface PlanResponse {
  plan: OnboardingPlan | null
  canStart: boolean
}

export interface PlanTaskInput {
  id?: string
  title: string
  owner: ChecklistTask['owner']
  type: TaskType | null
  dueOn: string
}

export interface PlanOutcomeInput {
  id?: string
  title: string
  measure: string
  dueDay: number
}

export interface PlanInput {
  editVersion: number
  tasks: PlanTaskInput[]
  outcomes: PlanOutcomeInput[]
  reason?: string | null
}

export interface NoteInput {
  outcomeId?: string | null
  parentId?: string | null
  tag?: NoteTag | null
  text: string
}

export interface PlanSummary {
  planId: string
  staffId: string
  day: number
  lengthDays: number
  startDate: string
  state: PlanState
  status: ListStatus
  why: string
  flags: Flag[]
  counts: PlanCounts
  lastReview: { day: number; rating: CheckinRating | null } | null
  nextCheckin: {
    day: number
    dueOn: string
    status: CheckinSlot['status']
  } | null
}

export type TeamOnboarding = Pick<
  PlanSummary,
  'day' | 'lengthDays' | 'state' | 'status' | 'why' | 'nextCheckin'
>

export interface OnboardingRow extends PlanSummary {
  name: string
  jobTitle: string
  managerName: string | null
}

export interface OnboardingList {
  stats: {
    inOnboarding: number
    notSent: number
    waiting: number
    atRisk: number
  }
  counts: Record<ListFilter, number>
  rows: OnboardingRow[]
  total: number
}

export interface CheckinRow {
  outcomeId: string
  versionId: string
  title: string
  measure: string
  confirmedAt: string
  challenge: { text: string; createdAt: string } | null
}

export interface CheckinInput {
  rating: CheckinRating | null
  lines: Array<{ outcomeId: string; result: LineResult | null; note: string }>
  wentWell: string
  toImprove: string
  support: string
  recommendation?: Recommendation | null
  recommendationReason?: string | null
  extendOutcomeIds?: string[] | null
}

export interface CheckinForm {
  day: number
  dueOn: string
  staffName: string
  days: CheckinSlot[]
  rows: CheckinRow[]
  unconfirmed: Array<{ outcomeId: string; title: string }>
  needsRecommendation: boolean
  extendable: Array<{ outcomeId: string; title: string }>
  saved:
    | (Omit<CheckinInput, 'lines'> & {
        lines: CheckinLine[]
        sharedAt: string | null
      })
    | null
  review: {
    authorName: string
    writtenAsHr: boolean
    sharedAt: string
    reply: string | null
    knowsExpectations: boolean | null
    repliedAt: string | null
  } | null
  planStatus: {
    version: number
    confirmed: number
    outcomes: number
    openQuestions: number
  }
  notesSince: PlanNote[]
  earlierReviews: Array<{
    day: number
    rating: CheckinRating | null
    sharedAt: string | null
  }>
}

export interface RecordOutcome {
  outcomeId: string
  title: string
  dueDay: number
  confirmedAt: string | null
  lastResult: { result: LineResult; day: number; sharedAt: string } | null
  changedAfterConfirm: boolean
}

export interface RecordCheck {
  applies: boolean
  reasonRequired: boolean
  staffName: string
  day: number
  lengthDays: number
  planVersion: number
  latestVersionConfirmedAt: string | null
  confirmed: number
  outcomes: number
  notMet: number
  reviews: Array<{
    day: number
    rating: CheckinRating | null
    sharedAt: string
    lines: Array<{ title: string; result: LineResult }>
  }>
  openQuestions: number
  notes: { total: number; challenges: number; latestChallenge: string | null }
  outcomeRecords: RecordOutcome[]
  warnings: Array<{ key: string; text: string }>
  reasons: EndReason[]
}

export interface PeriodOutcome {
  outcomeId: string
  versionId: string
  title: string
}

export interface FeedbackOutcomeResult extends PeriodOutcome {
  result: LineResult
}
