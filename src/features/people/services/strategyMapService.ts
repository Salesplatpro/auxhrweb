import { httpClient } from '@/features/auth/services/httpClient'

import { StrategyMap } from '../strategyMapTypes'
import { Envelope } from '../types'
import { goalCycleKey, goalCyclesKey } from './goalService'

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

export const strategyMapKey = (organizationId: string, cycleId: string) =>
  `${goalCycleKey(organizationId, cycleId)}/strategy-map`

export const fetchStrategyMap = (key: string) =>
  unwrap<StrategyMap>(httpClient.get(key))

export const checkConflicts = (key: string) =>
  unwrap<{ checked: number; flagged: number }>(httpClient.post(`${key}/check`))

export const dismissConflict = (organizationId: string, flagId: string) =>
  unwrap<Record<string, never>>(
    httpClient.post(
      `${goalCyclesKey(organizationId)}/conflicts/${flagId}/dismiss`,
    ),
  )
