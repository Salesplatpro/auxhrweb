import { httpClient } from '@/features/auth/services/httpClient'

import {
  RecipientCandidate,
  ScheduledReportsView,
  ScheduleInput,
} from '../scheduledReportTypes'
import { Envelope } from '../types'
import { staffBase } from './peopleService'

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

export const scheduledReportsKey = (organizationId: string) =>
  `${staffBase(organizationId)}/scheduled-reports`

export const fetchScheduledReports = (key: string) =>
  unwrap<ScheduledReportsView>(httpClient.get(key))

export const searchRecipients = (organizationId: string, search: string) =>
  unwrap<{ people: RecipientCandidate[] }>(
    httpClient.get(`${scheduledReportsKey(organizationId)}/recipients`, {
      params: { search },
    }),
  ).then((data) => data.people)

export const createSchedule = (organizationId: string, input: ScheduleInput) =>
  unwrap<{ id: string }>(
    httpClient.post(scheduledReportsKey(organizationId), input),
  )

export const updateSchedule = (
  organizationId: string,
  id: string,
  input: ScheduleInput,
) =>
  unwrap<{ id: string }>(
    httpClient.put(`${scheduledReportsKey(organizationId)}/${id}`, input),
  )

export const setScheduleStatus = (
  organizationId: string,
  id: string,
  status: 'on' | 'paused',
) =>
  unwrap<Record<string, never>>(
    httpClient.post(`${scheduledReportsKey(organizationId)}/${id}/status`, {
      status,
    }),
  )

export const removeSchedule = (organizationId: string, id: string) =>
  unwrap<Record<string, never>>(
    httpClient.delete(`${scheduledReportsKey(organizationId)}/${id}`),
  )
