import { httpClient } from '@/features/auth/services/httpClient'

import {
  CompanyDocumentList,
  CompanyPrioritiesState,
  PriorityDraft,
} from '../companyPriorityTypes'
import { Envelope } from '../types'
import { staffBase } from './peopleService'

const AI_TIMEOUT = { timeout: 120_000 }

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

export const companyDocumentsKey = (organizationId: string) =>
  `${staffBase(organizationId)}/company-profile/documents`

export const companyPrioritiesKey = (organizationId: string) =>
  `${staffBase(organizationId)}/company-profile/priorities`

export const fetchCompanyDocuments = (organizationId: string) =>
  unwrap<CompanyDocumentList>(
    httpClient.get(companyDocumentsKey(organizationId)),
  )

export const fetchCompanyPriorities = (organizationId: string) =>
  unwrap<{ state: CompanyPrioritiesState }>(
    httpClient.get(companyPrioritiesKey(organizationId)),
  ).then((data) => data.state)

export const uploadCompanyDocument = (organizationId: string, file: File) => {
  const form = new FormData()
  form.append('file', file)
  return unwrap<{ state: CompanyPrioritiesState }>(
    httpClient.post(companyDocumentsKey(organizationId), form, AI_TIMEOUT),
  ).then((data) => data.state)
}

export const removeCompanyDocument = (
  organizationId: string,
  documentId: string,
) =>
  unwrap<{ state: CompanyPrioritiesState }>(
    httpClient.delete(`${companyDocumentsKey(organizationId)}/${documentId}`),
  ).then((data) => data.state)

export const saveCompanyPriorities = (
  organizationId: string,
  input: { version: number; confirm: boolean; priorities: PriorityDraft[] },
) =>
  unwrap<{ state: CompanyPrioritiesState }>(
    httpClient.put(companyPrioritiesKey(organizationId), input),
  ).then((data) => data.state)
