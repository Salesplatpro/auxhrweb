import { httpClient } from '@/features/auth/services/httpClient'

import {
  Answers,
  Candidate,
  CycleInput,
  Feedback360Results,
  Feedback360Setup,
  My360,
  Progress,
  RequestForm,
  RequestRow,
  Themes,
} from '../feedback360Types'
import { Envelope } from '../types'
import { MY_WORK_KEY, staffBase } from './peopleService'

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

export const setupKey = (organizationId: string) =>
  `${staffBase(organizationId)}/feedback-360`

export const fetchSetup = (key: string) =>
  unwrap<Feedback360Setup>(httpClient.get(key))

export const createRound = (organizationId: string, input: CycleInput) =>
  unwrap<Record<string, unknown>>(
    httpClient.post(setupKey(organizationId), input),
  )

export const progressKey = (
  organizationId: string,
  cycleId: string,
  search: string,
  offset: number,
  limit: number,
) =>
  `${setupKey(organizationId)}/${cycleId}/progress?${new URLSearchParams({
    search,
    offset: String(offset),
    limit: String(limit),
  })}`

export const fetchProgress = (key: string) =>
  unwrap<Progress>(httpClient.get(key))

const mine = (staffId: string) => `${MY_WORK_KEY}/${staffId}/feedback-360`

export const requestsKey = (staffId: string) => mine(staffId)

export const fetchRequests = (key: string) =>
  unwrap<{ requests: RequestRow[] }>(httpClient.get(key)).then(
    (data) => data.requests,
  )

export const requestFormKey = (staffId: string, requestId: string) =>
  `${mine(staffId)}/requests/${requestId}`

export const fetchRequestForm = (key: string) =>
  unwrap<{ form: RequestForm }>(httpClient.get(key)).then((data) => data.form)

export const saveDraft = (
  staffId: string,
  requestId: string,
  answers: Answers,
) =>
  unwrap<{ request: RequestRow }>(
    httpClient.put(requestFormKey(staffId, requestId), answers),
  )

export const sendAnswers = (
  staffId: string,
  requestId: string,
  answers: Answers,
) =>
  unwrap<{ request: RequestRow }>(
    httpClient.post(`${requestFormKey(staffId, requestId)}/send`, answers),
  )

export const my360Key = (staffId: string) => `${mine(staffId)}/mine`

export const fetchMy360 = (key: string) => unwrap<My360>(httpClient.get(key))

export const searchCandidates = (staffId: string, search: string) =>
  unwrap<{ candidates: Candidate[] }>(
    httpClient.get(`${mine(staffId)}/candidates`, { params: { search } }),
  ).then((data) => data.candidates)

export const choosePeers = (
  staffId: string,
  cycleId: string,
  peerStaffIds: string[],
) =>
  unwrap<Record<string, unknown>>(
    httpClient.post(`${mine(staffId)}/${cycleId}/peers`, { peerStaffIds }),
  )

export const askFor360 = (staffId: string, cycleId: string) =>
  unwrap<Record<string, never>>(
    httpClient.post(`${mine(staffId)}/${cycleId}/ask`),
  )

export const resultsKey = (staffId: string, cycleId: string) =>
  `${mine(staffId)}/${cycleId}/results`

export const fetchResults = (key: string) =>
  unwrap<{ results: Feedback360Results }>(httpClient.get(key)).then(
    (data) => data.results,
  )

export const writeThemes = (staffId: string, cycleId: string) =>
  unwrap<{ themes: Themes }>(
    httpClient.post(`${mine(staffId)}/${cycleId}/themes`),
  ).then((data) => data.themes)
