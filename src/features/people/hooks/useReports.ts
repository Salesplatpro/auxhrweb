import useSWR from 'swr'

import { StatusFilters } from '../reportTypes'
import {
  fetchQuestionSets,
  fetchReceivedTeamReports,
  fetchReminderTexts,
  fetchReportDetail,
  fetchReportForm,
  fetchReportSettings,
  fetchReportStatus,
  fetchTeamReportForm,
  fetchTeamRollup,
  fetchWhatsapp,
  fetchWhatsappConsent,
  questionSetsKey,
  receivedTeamReportsKey,
  reminderTextsKey,
  reportDetailKey,
  reportFormKey,
  reportSettingsKey,
  reportStatusKey,
  teamReportFormKey,
  teamRollupKey,
  whatsappConsentKey,
  whatsappKey,
} from '../services/reportService'

const quiet = { revalidateOnFocus: false }

export const useReportForm = (staffId: string, week?: string) => {
  const key = reportFormKey(staffId, week)
  const { data, error, isLoading, mutate } = useSWR(key, fetchReportForm, quiet)
  return { form: data ?? null, isLoading, hasError: !!error, mutate, key }
}

export const useTeamRollup = (
  staffId: string,
  week: string | undefined,
  weeks: number,
) => {
  const { data, error, isLoading } = useSWR(
    teamRollupKey(staffId, week, weeks),
    fetchTeamRollup,
    { ...quiet, keepPreviousData: true },
  )
  return { rollup: data ?? null, isLoading, hasError: !!error }
}

export const useReceivedTeamReports = (staffId: string, week?: string) => {
  const { data } = useSWR(
    receivedTeamReportsKey(staffId, week),
    fetchReceivedTeamReports,
    quiet,
  )
  return { reports: data ?? [] }
}

export const useTeamReportForm = (staffId: string, enabled: boolean) => {
  const key = enabled ? teamReportFormKey(staffId) : null
  const { data, error, isLoading, mutate } = useSWR(
    key,
    fetchTeamReportForm,
    quiet,
  )
  return { form: data ?? null, isLoading, hasError: !!error, mutate }
}

export const useWhatsappConsent = (staffId: string) => {
  const { data, mutate } = useSWR(
    whatsappConsentKey(staffId),
    () => fetchWhatsappConsent(staffId),
    quiet,
  )
  return { consent: data ?? null, mutate }
}

export const useReportStatus = (
  organizationId: string | null,
  filters: StatusFilters,
  page: number,
  pageSize: number,
) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId
      ? reportStatusKey(organizationId, filters, page, pageSize)
      : null,
    fetchReportStatus,
    { ...quiet, keepPreviousData: true },
  )
  return { status: data ?? null, isLoading, hasError: !!error, mutate }
}

export const useReportDetail = (
  organizationId: string | null,
  staffId: string | null,
  week?: string,
) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId && staffId
      ? reportDetailKey(organizationId, staffId, week)
      : null,
    fetchReportDetail,
    quiet,
  )
  return { detail: data ?? null, isLoading, hasError: !!error, mutate }
}

export const useReportSettings = (organizationId: string | null) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId ? reportSettingsKey(organizationId) : null,
    () => fetchReportSettings(organizationId!),
    quiet,
  )
  return { settings: data ?? null, isLoading, hasError: !!error, mutate }
}

export const useQuestionSets = (organizationId: string | null) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId ? questionSetsKey(organizationId) : null,
    () => fetchQuestionSets(organizationId!),
    quiet,
  )
  return { sets: data ?? null, isLoading, hasError: !!error, mutate }
}

export const useWhatsapp = (organizationId: string | null) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId ? whatsappKey(organizationId) : null,
    () => fetchWhatsapp(organizationId!),
    quiet,
  )
  return { whatsapp: data ?? null, isLoading, hasError: !!error, mutate }
}

export const useReminderTexts = (organizationId: string | null) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId ? reminderTextsKey(organizationId) : null,
    () => fetchReminderTexts(organizationId!),
    quiet,
  )
  return { texts: data ?? null, isLoading, hasError: !!error, mutate }
}
