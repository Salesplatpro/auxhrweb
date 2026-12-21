import { httpClient } from '@/features/auth/services/httpClient'

import { Envelope, HrDifference, HrSystemView, RecordsMode } from '../types'

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

export const hrSystemKey = (organizationId: string) =>
  `/organizations/${organizationId}/hr-system`

export const hrDifferencesKey = (organizationId: string) =>
  `${hrSystemKey(organizationId)}/differences`

export const fetchHrSystem = (key: string) =>
  unwrap<HrSystemView>(httpClient.get(key))

export const saveRecordsMode = (organizationId: string, mode: RecordsMode) =>
  unwrap<HrSystemView>(
    httpClient.put(`${hrSystemKey(organizationId)}/mode`, { mode }),
  )

export const connectHrSystem = (
  organizationId: string,
  provider: string,
  values: Record<string, string>,
) =>
  unwrap<HrSystemView>(
    httpClient.put(`${hrSystemKey(organizationId)}/${provider}`, { values }),
  )

export const disconnectHrSystem = (organizationId: string, provider: string) =>
  unwrap<HrSystemView>(
    httpClient.delete(`${hrSystemKey(organizationId)}/${provider}`),
  )

export const testHrSystem = (organizationId: string) =>
  unwrap<{ people: number; leavers: number }>(
    httpClient.post(`${hrSystemKey(organizationId)}/test`),
  )

export const fetchHrDifferences = (key: string) =>
  unwrap<{ differences: HrDifference[] }>(httpClient.get(key)).then(
    (data) => data.differences,
  )

export const decideHrDifference = (
  organizationId: string,
  differenceId: string,
  decision: 'keep' | 'apply',
) =>
  unwrap<{ differences: HrDifference[] }>(
    httpClient.post(`${hrDifferencesKey(organizationId)}/${differenceId}`, {
      decision,
    }),
  ).then((data) => data.differences)
