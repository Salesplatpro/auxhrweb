import { httpClient } from '@/features/auth/services/httpClient'

import {
  CheckinForm,
  CheckinInput,
  ListFilter,
  NoteInput,
  OnboardingList,
  OnboardingPlan,
  OnboardingTemplate,
  OutcomeStatus,
  PlanInput,
  PlanResponse,
  RecordCheck,
  TemplateInput,
  TemplateList,
} from '../onboardingTypes'
import { EndReason, Envelope } from '../types'
import { MY_WORK_KEY, staffBase } from './peopleService'

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

const planOf = (
  promise: Promise<{ data: Envelope<{ plan: OnboardingPlan }> }>,
) => unwrap(promise).then((data) => data.plan)

/** HR and a manager share every plan route; only this prefix differs. */
export const hrOnboardingBase = (organizationId: string, staffId: string) =>
  `${staffBase(organizationId)}/${staffId}/onboarding`

export const teamOnboardingBase = (managerStaffId: string, staffId: string) =>
  `${MY_WORK_KEY}/${managerStaffId}/team/${staffId}/onboarding`

export const myPlanKey = (staffId: string) =>
  `${MY_WORK_KEY}/${staffId}/onboarding`

export const templatesKey = (organizationId: string) =>
  `${staffBase(organizationId)}/onboarding-templates`

export const onboardingListKey = (
  organizationId: string,
  filter: ListFilter,
  q: string,
  offset: number,
  limit: number,
) => {
  const query = new URLSearchParams({
    filter,
    offset: String(offset),
    limit: String(limit),
  })
  if (q) query.set('q', q)
  return `${staffBase(organizationId)}/onboarding?${query.toString()}`
}

export const recordCheckKey = (organizationId: string, staffId: string) =>
  `${hrOnboardingBase(organizationId, staffId)}/record`

export const checkinKey = (base: string, day: number) =>
  `${base}/checkins/${day}`

export const fetchTemplates = (key: string) =>
  unwrap<TemplateList>(httpClient.get(key))

export const createTemplate = (organizationId: string, input: TemplateInput) =>
  unwrap<{ template: OnboardingTemplate }>(
    httpClient.post(templatesKey(organizationId), input),
  ).then((data) => data.template)

export const saveTemplate = (
  organizationId: string,
  templateId: string,
  input: TemplateInput & { version: number },
) =>
  unwrap<{ template: OnboardingTemplate }>(
    httpClient.put(`${templatesKey(organizationId)}/${templateId}`, input),
  ).then((data) => data.template)

export const duplicateTemplate = (organizationId: string, templateId: string) =>
  unwrap<{ template: OnboardingTemplate }>(
    httpClient.post(`${templatesKey(organizationId)}/${templateId}/duplicate`),
  ).then((data) => data.template)

export const fetchOnboardingList = (key: string) =>
  unwrap<OnboardingList>(httpClient.get(key))

export const fetchPlan = (base: string) =>
  unwrap<PlanResponse>(httpClient.get(base))

export const startPlan = (base: string) => planOf(httpClient.post(base))

export const savePlan = (base: string, input: PlanInput) =>
  planOf(httpClient.put(base, input))

export const sendPlan = (base: string, editVersion: number) =>
  planOf(httpClient.post(`${base}/send`, { editVersion }))

export const setOutcomeStatus = (
  base: string,
  outcomeId: string,
  status: OutcomeStatus,
  note: string | null,
) =>
  planOf(
    httpClient.post(`${base}/outcomes/${outcomeId}/status`, { status, note }),
  )

/** `base` is a manager or HR plan path, or the hire's own `myPlanKey`. */
export const addNote = (base: string, input: NoteInput) =>
  planOf(httpClient.post(`${base}/notes`, input))

export const editNote = (base: string, noteId: string, text: string) =>
  planOf(httpClient.patch(`${base}/notes/${noteId}`, { text }))

export const fetchCheckinForm = (key: string) =>
  unwrap<{ review: CheckinForm }>(httpClient.get(key)).then(
    (data) => data.review,
  )

export const saveCheckinDraft = (
  base: string,
  day: number,
  input: CheckinInput,
) =>
  unwrap<{ review: CheckinForm }>(
    httpClient.put(checkinKey(base, day), input),
  ).then((data) => data.review)

export const shareCheckin = (base: string, day: number, input: CheckinInput) =>
  unwrap<{ review: CheckinForm }>(
    httpClient.post(checkinKey(base, day), input),
  ).then((data) => data.review)

export const fetchMyPlan = (key: string) => planOf(httpClient.get(key))

export const acknowledgeOutcome = (
  staffId: string,
  outcomeId: string,
  input: { versionId: string; answer: 'understood' | 'clarity'; note?: string },
) =>
  planOf(
    httpClient.post(
      `${myPlanKey(staffId)}/outcomes/${outcomeId}/acknowledge`,
      input,
    ),
  )

export const proposeOutcomeStatus = (
  staffId: string,
  outcomeId: string,
  status: OutcomeStatus,
) =>
  planOf(
    httpClient.post(`${myPlanKey(staffId)}/outcomes/${outcomeId}/status`, {
      status,
    }),
  )

export const replyToCheckin = (
  staffId: string,
  day: number,
  input: { reply: string; knowsExpectations: boolean },
) =>
  planOf(httpClient.post(`${myPlanKey(staffId)}/checkins/${day}/reply`, input))

export const fetchRecordCheck = (key: string) =>
  unwrap<{ record: RecordCheck }>(httpClient.get(key)).then(
    (data) => data.record,
  )

export const previewClosingSummary = (
  organizationId: string,
  staffId: string,
  input: {
    endDate: string
    reason: EndReason | null
    unmetOutcomeIds: string[]
  },
) =>
  unwrap<{ text: string }>(
    httpClient.post(
      `${hrOnboardingBase(organizationId, staffId)}/closing-summary`,
      input,
    ),
  ).then((data) => data.text)
