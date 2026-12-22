import { httpClient } from '@/features/auth/services/httpClient'

import { Envelope, StaffLeave } from '../types'
import { staffBase } from './peopleService'

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

export const leaveKey = (organizationId: string, staffId: string) =>
  `${staffBase(organizationId)}/${staffId}/leave`

export const fetchLeave = (key: string) =>
  unwrap<{ leave: StaffLeave[] }>(httpClient.get(key)).then(
    (data) => data.leave,
  )

export const addLeave = (
  organizationId: string,
  staffId: string,
  period: { startsOn: string; endsOn: string },
) =>
  unwrap<{ leave: StaffLeave }>(
    httpClient.post(leaveKey(organizationId, staffId), period),
  )

export const removeLeave = (
  organizationId: string,
  staffId: string,
  leaveId: string,
) =>
  unwrap<Record<string, never>>(
    httpClient.delete(`${leaveKey(organizationId, staffId)}/${leaveId}`),
  )
