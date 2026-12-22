import { httpClient } from '@/features/auth/services/httpClient'

import {
  AdviceCoach,
  AdviceSettings,
  CoachedPerson,
  CoachedRead,
  CoachInput,
} from '../adviceTypes'
import { Envelope } from '../types'
import { staffBase } from './peopleService'

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

export const adviceSettingsKey = (organizationId: string) =>
  `${staffBase(organizationId)}/advice-settings`

export const fetchAdviceSettings = (key: string) =>
  unwrap<AdviceSettings>(httpClient.get(key))

export const addAdviceCoach = (organizationId: string, input: CoachInput) =>
  unwrap<{ coach: AdviceCoach }>(
    httpClient.post(`${staffBase(organizationId)}/advice-coaches`, input),
  )

export const removeAdviceCoach = (organizationId: string, coachId: string) =>
  unwrap<Record<string, never>>(
    httpClient.delete(`${staffBase(organizationId)}/advice-coaches/${coachId}`),
  )

export const coachingKey = (organizationId: string) =>
  `${staffBase(organizationId)}/coaching`

export const fetchCoaching = (key: string) =>
  unwrap<{ people: CoachedPerson[] }>(httpClient.get(key)).then(
    (data) => data.people,
  )

export const coachedPersonKey = (organizationId: string, staffId: string) =>
  `${coachingKey(organizationId)}/${staffId}`

export const fetchCoachedPerson = (key: string) =>
  unwrap<CoachedRead>(httpClient.get(key))
