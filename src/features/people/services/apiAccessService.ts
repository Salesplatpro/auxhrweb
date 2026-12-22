import { httpClient } from '@/features/auth/services/httpClient'

import {
  ApiAccessView,
  ApiScope,
  WebhookEvent,
  WebhookRow,
} from '../apiAccessTypes'
import { Envelope } from '../types'

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

export const apiAccessKey = (organizationId: string) =>
  `/organizations/${organizationId}/api-access`

export const fetchApiAccess = (key: string) =>
  unwrap<ApiAccessView>(httpClient.get(key))

export const createApiKey = (
  organizationId: string,
  input: { name: string; scopes: ApiScope[] },
) =>
  unwrap<{ key: string; view: ApiAccessView }>(
    httpClient.post(`${apiAccessKey(organizationId)}/keys`, input),
  )

export const revokeApiKey = (organizationId: string, keyId: string) =>
  unwrap<ApiAccessView>(
    httpClient.delete(`${apiAccessKey(organizationId)}/keys/${keyId}`),
  )

export const addWebhook = (
  organizationId: string,
  input: { event: WebhookEvent; url: string },
) =>
  unwrap<{ secret: string; webhook: WebhookRow }>(
    httpClient.post(`${apiAccessKey(organizationId)}/webhooks`, input),
  )

export const removeWebhook = (organizationId: string, webhookId: string) =>
  unwrap<Record<string, never>>(
    httpClient.delete(`${apiAccessKey(organizationId)}/webhooks/${webhookId}`),
  )
