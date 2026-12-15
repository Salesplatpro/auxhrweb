import useSWR, { mutate as globalMutate } from 'swr'

import { CompanyPrioritiesState } from '../companyPriorityTypes'
import {
  companyDocumentsKey,
  companyPrioritiesKey,
  fetchCompanyDocuments,
  fetchCompanyPriorities,
} from '../services/companyPriorityService'

export const useCompanyDocuments = (organizationId: string | null) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId ? companyDocumentsKey(organizationId) : null,
    () => fetchCompanyDocuments(organizationId!),
    { revalidateOnFocus: false },
  )
  return {
    documents: data?.documents ?? [],
    canManage: data?.canManage ?? false,
    isLoading,
    hasError: !!error,
    mutate,
  }
}

export const useCompanyPriorities = (organizationId: string | null) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId ? companyPrioritiesKey(organizationId) : null,
    () => fetchCompanyPriorities(organizationId!),
    { revalidateOnFocus: false },
  )
  return { state: data ?? null, isLoading, hasError: !!error, mutate }
}

/** Both screens show the same documents, so a change on one refreshes the other. */
export const shareCompanyPriorities = async (
  organizationId: string,
  state: CompanyPrioritiesState,
) => {
  await Promise.all([
    globalMutate(companyPrioritiesKey(organizationId), state, {
      revalidate: false,
    }),
    globalMutate(
      companyDocumentsKey(organizationId),
      { canManage: state.canManage, documents: state.documents },
      { revalidate: false },
    ),
  ])
}
