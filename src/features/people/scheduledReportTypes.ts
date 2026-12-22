export type ScheduledReportKind =
  | 'weekly_status'
  | 'goal_progress'
  | 'quarterly_review'
  | 'workload_watch'
export type ScheduledFrequency = 'weekly' | 'monthly' | 'after_calibration'
export type ReportFormat = 'email' | 'pdf' | 'pdf_email'

export interface ScheduleRow {
  id: string
  kind: ScheduledReportKind
  label: string
  department: { id: string; name: string } | null
  frequency: ScheduledFrequency
  weekday: number | null
  monthDay: number | null
  hour: number
  format: ReportFormat
  status: 'on' | 'paused'
  recipients: Array<{ staffId: string; name: string }>
  lastSentAt: string | null
  nextAt: string | null
}

export interface ScheduledReportsView {
  schedules: ScheduleRow[]
  kinds: Array<{ key: ScheduledReportKind; label: string }>
  departments: Array<{ id: string; name: string }>
  limits: { schedules: number; recipients: number }
}

export interface ScheduleInput {
  kind: ScheduledReportKind
  departmentId: string | null
  frequency: ScheduledFrequency
  weekday: number | null
  monthDay: number | null
  hour: number
  format: ReportFormat
  recipientStaffIds: string[]
}

export interface RecipientCandidate {
  staffId: string
  fullName: string
  jobTitle: string | null
}
