import { httpClient } from '@/features/auth/services/httpClient'

import { PurgePreview, RetentionInput, RetentionView } from '../retentionTypes'
import { Envelope } from '../types'

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

export const retentionKey = (organizationId: string) =>
  `/organizations/${organizationId}/retention`

export const fetchRetention = (key: string) =>
  unwrap<RetentionView>(httpClient.get(key))

export const saveRetention = (
  organizationId: string,
  rules: RetentionInput[],
) =>
  unwrap<RetentionView>(httpClient.put(retentionKey(organizationId), { rules }))

export const setLegalReview = (organizationId: string, reviewed: boolean) =>
  unwrap<RetentionView>(
    httpClient.put(`${retentionKey(organizationId)}/legal-review`, {
      reviewed,
    }),
  )

export const previewRetention = (organizationId: string) =>
  unwrap<PurgePreview>(
    httpClient.post(`${retentionKey(organizationId)}/preview`),
  )
