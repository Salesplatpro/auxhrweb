import { httpClient } from '@/features/auth/services/httpClient'

import { RevenueComparison, SavedRecommendations } from '../revenueTypes'
import { Envelope } from '../types'
import { staffBase } from './peopleService'

const AI_TIMEOUT = { timeout: 90_000 }

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

export const revenueComparisonKey = (organizationId: string, quarter: string) =>
  `${staffBase(organizationId)}/revenue-comparison?quarter=${quarter}`

export const fetchRevenueComparison = (key: string) =>
  unwrap<RevenueComparison>(httpClient.get(key))

export const requestRevenueRecommendations = (
  organizationId: string,
  quarter: string,
) =>
  unwrap<{ recommendations: SavedRecommendations }>(
    httpClient.post(
      `${staffBase(organizationId)}/revenue-comparison/recommendations`,
      { quarter },
      AI_TIMEOUT,
    ),
  ).then((data) => data.recommendations)
