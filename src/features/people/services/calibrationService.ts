import { httpClient } from '@/features/auth/services/httpClient'

import {
  CalibrationPerson,
  CalibrationView,
  RatingChange,
} from '../calibrationTypes'
import { Envelope } from '../types'

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

export const calibrationBase = (organizationId: string, cycleId: string) =>
  `/organizations/${organizationId}/goal-cycles/${cycleId}/calibration`

export const calibrationKey = (
  base: string,
  departmentId: string | null,
  compareWith: string | null,
) => {
  const params = new URLSearchParams()
  if (departmentId) params.set('departmentId', departmentId)
  if (compareWith) params.set('compareWith', compareWith)
  const query = params.toString()
  return query ? `${base}?${query}` : base
}

export const fetchCalibration = (key: string) =>
  unwrap<CalibrationView>(httpClient.get(key))

export const managerPeopleKey = (base: string, managerId: string | null) =>
  `${base}/managers/${managerId ?? 'none'}/people`

export const fetchManagerPeople = (key: string) =>
  unwrap<{ people: CalibrationPerson[]; total: number }>(httpClient.get(key))

export const changesKey = (base: string) => `${base}/changes`

export const fetchChanges = (key: string) =>
  unwrap<{ changes: RatingChange[]; total: number }>(httpClient.get(key))

export const changeRating = (
  base: string,
  staffId: string,
  input: { rating: number; reason: string },
) =>
  unwrap<{ person: CalibrationPerson }>(
    httpClient.post(`${base}/ratings/${staffId}`, input),
  )

export const lockRatings = (base: string) =>
  unwrap<Record<string, never>>(httpClient.post(`${base}/lock`))
