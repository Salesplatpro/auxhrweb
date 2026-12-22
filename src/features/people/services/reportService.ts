import { httpClient } from '@/features/auth/services/httpClient'

import {
  QuestionSet,
  QuestionSets,
  ReminderTexts,
  RemindInput,
  ReportDetail,
  ReportForm,
  ReportInput,
  ReportQuestion,
  ReportSettings,
  ReportStatusPage,
  StaffReport,
  StatusFilters,
  StatusRow,
  TeamReport,
  TeamReportForm,
  TeamReportInput,
  TeamRollup,
  WhatsappConsent,
  WhatsappSettings,
} from '../reportTypes'
import { Envelope } from '../types'
import { MY_WORK_KEY } from './peopleService'

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

const withWeek = (path: string, week?: string) =>
  week ? `${path}?week=${encodeURIComponent(week)}` : path

export const reportFormKey = (staffId: string, week?: string) =>
  withWeek(`${MY_WORK_KEY}/${staffId}/weekly-report`, week)

export const teamRollupKey = (
  staffId: string,
  week: string | undefined,
  weeks: number,
) => {
  const query = new URLSearchParams({ weeks: String(weeks) })
  if (week) query.set('week', week)
  return `${MY_WORK_KEY}/${staffId}/team-reports?${query.toString()}`
}

export const receivedTeamReportsKey = (staffId: string, week?: string) =>
  withWeek(`${MY_WORK_KEY}/${staffId}/team-reports/received`, week)

export const teamReportFormKey = (staffId: string, week?: string) =>
  withWeek(`${MY_WORK_KEY}/${staffId}/team-report`, week)

export const whatsappConsentKey = (staffId: string) =>
  `${MY_WORK_KEY}/${staffId}/whatsapp-consent`

export const fetchReportForm = (key: string) =>
  unwrap<ReportForm>(httpClient.get(key))

export const saveReportDraft = (
  staffId: string,
  week: string,
  input: ReportInput,
) =>
  unwrap<{ savedAt: string }>(
    httpClient.put(
      `${MY_WORK_KEY}/${staffId}/weekly-report/${week}/draft`,
      input,
    ),
  )

export const sendStaffReport = (
  staffId: string,
  week: string,
  input: ReportInput,
) =>
  unwrap<{ report: StaffReport }>(
    httpClient.post(
      `${MY_WORK_KEY}/${staffId}/weekly-report/${week}/send`,
      input,
    ),
  ).then((data) => data.report)

export const markNoReport = (
  staffId: string,
  week: string,
  input: { reason: string; note: string | null },
) =>
  unwrap<unknown>(
    httpClient.put(
      `${MY_WORK_KEY}/${staffId}/weekly-report/${week}/no-report`,
      input,
    ),
  )

export const clearNoReport = (staffId: string, week: string) =>
  unwrap<unknown>(
    httpClient.delete(
      `${MY_WORK_KEY}/${staffId}/weekly-report/${week}/no-report`,
    ),
  )

export const fetchTeamRollup = (key: string) =>
  unwrap<TeamRollup>(httpClient.get(key))

export const fetchReceivedTeamReports = (key: string) =>
  unwrap<{ reports: TeamReport[] }>(httpClient.get(key)).then(
    (data) => data.reports,
  )

export const fetchTeamReportForm = (key: string) =>
  unwrap<TeamReportForm>(httpClient.get(key))

export const saveTeamReportDraft = (
  staffId: string,
  week: string,
  input: TeamReportInput,
) =>
  unwrap<{ savedAt: string }>(
    httpClient.put(
      `${MY_WORK_KEY}/${staffId}/team-report/${week}/draft`,
      input,
    ),
  )

export const sendTeamReport = (
  staffId: string,
  week: string,
  input: TeamReportInput,
) =>
  unwrap<{ report: TeamReport }>(
    httpClient.post(
      `${MY_WORK_KEY}/${staffId}/team-report/${week}/send`,
      input,
    ),
  ).then((data) => data.report)

export const fetchWhatsappConsent = (staffId: string) =>
  unwrap<{ consent: WhatsappConsent }>(
    httpClient.get(whatsappConsentKey(staffId)),
  ).then((data) => data.consent)

export const saveWhatsappConsent = (
  staffId: string,
  input: { agreed: boolean; phone: string | null },
) =>
  unwrap<{ consent: WhatsappConsent }>(
    httpClient.put(whatsappConsentKey(staffId), input),
  ).then((data) => data.consent)

const hrBase = (organizationId: string) =>
  `/organizations/${organizationId}/weekly-reports`

const filterQuery = (filters: StatusFilters) => {
  const query = new URLSearchParams()
  Object.entries(filters).forEach(([key, value]) => {
    if (value) query.set(key, String(value))
  })
  return query
}

export const reportStatusKey = (
  organizationId: string,
  filters: StatusFilters,
  page: number,
  pageSize: number,
) => {
  const query = filterQuery(filters)
  query.set('page', String(page))
  query.set('pageSize', String(pageSize))
  return `${hrBase(organizationId)}/status?${query.toString()}`
}

export const fetchReportStatus = (key: string) =>
  unwrap<ReportStatusPage>(httpClient.get(key))

export const exportReportStatus = (
  organizationId: string,
  filters: StatusFilters,
) =>
  unwrap<{ weekStart: string; rows: StatusRow[]; truncated: boolean }>(
    httpClient.get(
      `${hrBase(organizationId)}/status/export?${filterQuery(
        filters,
      ).toString()}`,
    ),
  )

export const reportDetailKey = (
  organizationId: string,
  staffId: string,
  week?: string,
) => withWeek(`${hrBase(organizationId)}/status/${staffId}`, week)

export const fetchReportDetail = (key: string) =>
  unwrap<ReportDetail>(httpClient.get(key))

export const countRemindable = (organizationId: string, input: RemindInput) =>
  unwrap<{ count: number; saved: number; notStarted: number }>(
    httpClient.post(`${hrBase(organizationId)}/remind/count`, input),
  )

export const remindPeople = (
  organizationId: string,
  input: RemindInput & { whatsapp: boolean; message: string },
) =>
  unwrap<{ queued: number }>(
    httpClient.post(`${hrBase(organizationId)}/remind`, input),
  )

export const reportSettingsKey = (organizationId: string) =>
  `${hrBase(organizationId)}/settings`

export const fetchReportSettings = (organizationId: string) =>
  unwrap<{ settings: ReportSettings }>(
    httpClient.get(reportSettingsKey(organizationId)),
  ).then((data) => data.settings)

export const saveReportSettings = (
  organizationId: string,
  settings: ReportSettings,
) =>
  unwrap<{ settings: ReportSettings }>(
    httpClient.put(reportSettingsKey(organizationId), settings),
  ).then((data) => data.settings)

export const questionSetsKey = (organizationId: string) =>
  `${hrBase(organizationId)}/questions`

export const fetchQuestionSets = (organizationId: string) =>
  unwrap<QuestionSets>(httpClient.get(questionSetsKey(organizationId)))

export const saveQuestionSet = (
  organizationId: string,
  departmentId: string | null,
  questions: Array<Omit<ReportQuestion, 'id'> & { id?: string }>,
) =>
  unwrap<{ set: QuestionSet }>(
    httpClient.put(
      `${questionSetsKey(organizationId)}/${departmentId ?? 'default'}`,
      {
        questions,
      },
    ),
  ).then((data) => data.set)

export const reminderTextsKey = (organizationId: string) =>
  `${hrBase(organizationId)}/reminder-texts`

export const fetchReminderTexts = (organizationId: string) =>
  unwrap<ReminderTexts>(httpClient.get(reminderTextsKey(organizationId)))

export const saveReminderText = (
  organizationId: string,
  departmentId: string | null,
  text: string | null,
) =>
  unwrap<ReminderTexts>(
    httpClient.put(
      `${reminderTextsKey(organizationId)}/${departmentId ?? 'default'}`,
      { text },
    ),
  )

export const whatsappKey = (organizationId: string) =>
  `/organizations/${organizationId}/whatsapp`

export const fetchWhatsapp = (organizationId: string) =>
  unwrap<WhatsappSettings>(httpClient.get(whatsappKey(organizationId)))

export const connectWhatsapp = (
  organizationId: string,
  input: {
    phoneNumberId: string
    businessAccountId: string
    accessToken: string
  },
) =>
  unwrap<WhatsappSettings>(httpClient.put(whatsappKey(organizationId), input))

export const updateWhatsapp = (
  organizationId: string,
  fallbackToEmail: boolean,
) =>
  unwrap<WhatsappSettings>(
    httpClient.patch(whatsappKey(organizationId), { fallbackToEmail }),
  )

export const disconnectWhatsapp = (organizationId: string) =>
  unwrap<unknown>(httpClient.delete(whatsappKey(organizationId)))

export const sendWhatsappTest = (organizationId: string, to: string) =>
  unwrap<unknown>(
    httpClient.post(`${whatsappKey(organizationId)}/test`, { to }),
  )
