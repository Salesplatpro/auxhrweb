import useSWR from 'swr'

import {
  branchKey,
  fetchBranch,
  fetchLadder,
  fetchLines,
  fetchLinkableJobs,
  fetchOrganogram,
  fetchRoles,
  ladderKey,
  linesKey,
  linkableJobsKey,
  organogramKey,
  rolesKey,
} from '../services/structureService'
import { OrgBranchQuery } from '../structureTypes'

/** The reporting-line history is a read of the person's record, so it is logged and not refetched on focus. */
const VIEW_LOGGED_OPTIONS = {
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  shouldRetryOnError: false,
} as const

export const useLadder = (organizationId: string | null) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId ? ladderKey(organizationId) : null,
    () => fetchLadder(organizationId!),
  )
  return { ladder: data ?? null, isLoading, hasError: !!error, mutate }
}

export const useRoles = (organizationId: string | null) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId ? rolesKey(organizationId) : null,
    () => fetchRoles(organizationId!),
  )
  return { roles: data?.roles ?? [], isLoading, hasError: !!error, mutate }
}

export const useReportingLines = (
  organizationId: string | null,
  staffId: string | null,
) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId && staffId ? linesKey(organizationId, staffId) : null,
    () => fetchLines(organizationId!, staffId!),
    VIEW_LOGGED_OPTIONS,
  )
  return { lines: data ?? [], isLoading, hasError: !!error, mutate }
}

export const useOrgBranch = (
  organizationId: string | null,
  query: OrgBranchQuery | null,
) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId && query ? branchKey(organizationId, query) : null,
    () => fetchBranch(organizationId!, query!),
    { keepPreviousData: true },
  )
  return { branch: data ?? null, isLoading, hasError: !!error, mutate }
}

export const useLinkableJobs = (
  organizationId: string | null,
  open: boolean,
) => {
  const { data, isLoading } = useSWR(
    organizationId && open ? linkableJobsKey(organizationId) : null,
    () => fetchLinkableJobs(organizationId!),
  )
  return { jobs: data ?? [], isLoading }
}

export const useOrganogram = (organizationId: string | null) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId ? organogramKey(organizationId) : null,
    () => fetchOrganogram(organizationId!),
    { revalidateOnFocus: false },
  )
  return {
    draft: data ?? null,
    isLoading,
    hasError: !!error,
    mutate,
  }
}
