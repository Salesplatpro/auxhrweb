import { WeeklyReport, Workload } from './types'

export type { Workload }
export type ReportStatus =
  | 'sent'
  | 'late'
  | 'saved'
  | 'not_started'
  | 'no_report'
export type QuestionType = 'text' | 'number' | 'yes_no' | 'choice'
export type NoReportReason =
  | 'annual_leave'
  | 'sick_leave'
  | 'public_holiday'
  | 'other'

export interface ReportQuestion {
  id: string
  label: string
  type: QuestionType
  hint: string | null
  choices: string[]
}

export type AnswerValue = string | number | boolean | null

interface AnsweredQuestion {
  id: string
  label: string
  type: QuestionType
  answer: AnswerValue
}

interface SentGoalLine {
  goalId: string
  keyResultId: string | null
  title: string
  unit: string | null
  previous: number
  value: number
}

export interface StaffReport extends WeeklyReport {
  workload: Workload | null
  answers: { questions: AnsweredQuestion[]; goals: SentGoalLine[] } | null
  recipientName: string | null
  isLate: boolean
}

export interface GoalLine {
  goalId: string
  keyResultId: string | null
  goalTitle: string
  title: string
  unit: string | null
  lastWeek: number
  current: number
  editable: boolean
  updatedThisWeek: boolean
}

export interface ReportInput {
  did: string
  blocked: string
  nextWeek: string
  workload: Workload | null
  answers: Record<string, AnswerValue>
  goals: Array<{ goalId: string; keyResultId: string | null; value: number }>
}

export interface ReportForm {
  weekStart: string
  weekEnd: string
  dueAt: string
  status: ReportStatus
  recipientName: string | null
  questions: ReportQuestion[]
  goals: GoalLine[]
  pendingGoals: Array<{ goalId: string; title: string; status: string }>
  draft: { content: ReportInput; savedAt: string } | null
  report: StaffReport | null
  absence: {
    reason: NoReportReason
    note: string | null
    createdAt: string
  } | null
  noReport: { allowed: boolean; reasons: NoReportReason[] }
  adviceOffered: boolean
  canEdit: boolean
}

export interface TeamRow {
  staffId: string
  fullName: string
  jobTitle: string
  dottedManagerName: string | null
  status: ReportStatus
  submittedAt: string | null
  savedAt: string | null
  reportId: string | null
  workload: Workload | null
  blocker: string | null
  goalProgress: number | null
  sentWeeks: number
}

interface TeamStats {
  total: number
  sent: number
  late: string[]
  notSent: string[]
  heavy: string[]
  averageProgress: number | null
}

export interface TeamRollup {
  weekStart: string
  weekEnd: string
  weeks: number
  dueWeekday: number
  cutoffTime: string
  stats: TeamStats
  rows: TeamRow[]
}

export interface Recognition {
  staffId: string
  fullName: string
  why: string
}

export interface TeamReportInput {
  teamProgress: string
  risks: string
  decisions: string
  recognition: Array<{ staffId: string; why: string }>
}

export interface TeamReport {
  id: string
  weekStart: string
  teamProgress: string
  risks: string
  decisions: string
  recognition: Recognition[]
  recipientName: string | null
  isLate: boolean
  submittedAt: string
  fromName?: string
}

export interface TeamReportForm {
  weekStart: string
  weekEnd: string
  recipientName: string | null
  stats: TeamStats
  members: Array<{ staffId: string; fullName: string }>
  draft: { content: TeamReportInput; savedAt: string } | null
  report: TeamReport | null
  canEdit: boolean
}

export interface StatusRow {
  staffId: string
  fullName: string
  jobTitle: string
  departmentName: string | null
  managerName: string | null
  status: ReportStatus
  submittedAt: string | null
  savedAt: string | null
  workload: Workload | null
  goalProgress: number | null
  noReportReason: NoReportReason | null
}

export interface StatusFilters {
  week?: string
  departmentId?: string
  managerStaffId?: string
  status?: ReportStatus
  workload?: Workload
  q?: string
}

export interface ReportStatusPage {
  weekStart: string
  weekEnd: string
  dueAt: string
  counts: {
    all: number
    sent: number
    saved: number
    late: number
    notStarted: number
    noReport: number
    heavy: number
  }
  lateNames: string[]
  notStartedNames: string[]
  lateDepartments: string[]
  notStartedDepartments: string[]
  rows: StatusRow[]
  page: number
  pageSize: number
  total: number
}

export interface ReportDetail {
  weekStart: string
  weekEnd: string
  person: {
    staffId: string
    fullName: string
    jobTitle: string
    managerName: string | null
    dottedManagerName: string | null
    departmentName: string | null
    levelName: string | null
  }
  status: ReportStatus
  savedAt: string | null
  report: StaffReport | null
  absence: { reason: NoReportReason; note: string | null } | null
  teamReport: Omit<TeamReport, 'id' | 'weekStart'> | null
  goals: {
    cycle: { name: string; framework: string } | null
    goals: Array<{
      id: string
      title: string
      status: string
      progress: number
    }>
  }
}

export interface ReportSettings {
  dueWeekday: number
  cutoffTime: string
  firstReminderEnabled: boolean
  firstReminderWeekday: number
  firstReminderTime: string
  secondReminderEnabled: boolean
  secondReminderTime: string
  lateNoticeEnabled: boolean
  allowNoReport: boolean
  noReportReasons: NoReportReason[]
  updatedByName?: string | null
  updatedAt?: string | null
}

export interface QuestionSet {
  departmentId: string | null
  name: string
  people: number
  questions: ReportQuestion[]
  custom: boolean
  startsOn: string | null
  updatedByName: string | null
}

export interface QuestionSets {
  core: Array<{ id: string; label: string; type: string }>
  departments: QuestionSet[]
  everyoneElse: QuestionSet
  nextWeek: string
}

export interface ReminderTexts {
  defaultText: string
  placeholders: string[]
  company: string | null
  departments: Array<{ id: string; name: string; text: string | null }>
}

export interface RemindInput {
  week?: string
  departmentId?: string | null
  managerStaffId?: string | null
  statuses: Array<'saved' | 'not_started'>
}

export interface WhatsappSettings {
  connected: boolean
  reachable: boolean
  account: {
    displayPhone: string
    displayName: string
    nameStatus: string | null
    messagingLimitTier: string | null
    qualityRating: string | null
    fallbackToEmail: boolean
    connectedAt: string
    connectedByName: string
  } | null
  templates: Array<{
    key: string
    name: string
    when: string
    language: string
    status: string | null
  }>
  consent: { agreed: number; notAgreed: number; total: number }
  deliveries: Array<{
    kind: string
    label: string
    sent: number
    delivered: number
    read: number
    fellBack: number
    failed: number
  }>
}

export interface WhatsappConsent {
  answered: boolean
  agreed: boolean
  phone: string | null
  available: boolean
}
