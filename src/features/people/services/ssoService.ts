import { httpClient } from '@/features/auth/services/httpClient'

import { SsoInput, SsoView } from '../ssoTypes'
import { Envelope } from '../types'

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

export const ssoKey = (organizationId: string) =>
  `/organizations/${organizationId}/sso`

export const fetchSso = (key: string) => unwrap<SsoView>(httpClient.get(key))

export const saveSso = (organizationId: string, input: SsoInput) =>
  unwrap<SsoView>(httpClient.put(ssoKey(organizationId), input))

export const addSsoDomain = (organizationId: string, domain: string) =>
  unwrap<SsoView>(
    httpClient.post(`${ssoKey(organizationId)}/domains`, { domain }),
  )

export const verifySsoDomain = (organizationId: string, domainId: string) =>
  unwrap<SsoView>(
    httpClient.post(`${ssoKey(organizationId)}/domains/${domainId}/verify`),
  )

export const removeSsoDomain = (organizationId: string, domainId: string) =>
  unwrap<SsoView>(
    httpClient.delete(`${ssoKey(organizationId)}/domains/${domainId}`),
  )

export const startSsoTest = (organizationId: string) =>
  unwrap<{ redirectUrl: string }>(
    httpClient.post(`${ssoKey(organizationId)}/test`),
  )

export const createDirectoryToken = (organizationId: string) =>
  unwrap<{ token: string; view: SsoView }>(
    httpClient.post(`${ssoKey(organizationId)}/directory-token`),
  )

export const removeDirectoryToken = (organizationId: string) =>
  unwrap<SsoView>(
    httpClient.delete(`${ssoKey(organizationId)}/directory-token`),
  )
