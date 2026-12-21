import { useState } from 'react'
import useSWR, { useSWRConfig } from 'swr'

import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import {
  fetchGoalReports,
  fetchLeadershipView,
  fetchMyPerformance,
  fetchMyTeam,
  fetchPerformance,
  fetchQuarterlyReview,
  fetchTeamMemberDetails,
  leadershipViewKey,
  myPerformanceKey,
  quarterlyReviewKey,
  teamMemberDetailsKey,
} from '../services/peopleService'
import { isNotFound } from '../utils/isForbidden'

/** Each of these reads writes an access log line, so focus and reconnect don't refetch. */
export const VIEW_LOGGED_OPTIONS = {
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  shouldRetryOnError: false,
} as const

export const usePerformance = (base: string | null) => {
  const { data, error, isLoading } = useSWR(
    base,
    (key: string) => fetchPerformance(key),
    VIEW_LOGGED_OPTIONS,
  )
  return {
    performance: data ?? null,
    isLoading,
    hasError: !!error,
    isNotFound: isNotFound(error),
  }
}

export const useMyPerformance = (staffId: string) => {
  const { data, error, isLoading } = useSWR(
    myPerformanceKey(staffId),
    () => fetchMyPerformance(staffId),
    VIEW_LOGGED_OPTIONS,
  )
  return { performance: data ?? null, isLoading, hasError: !!error }
}

export const useMyTeam = (managerStaffId: string) => {
  const { data, error, isLoading } = useSWR(
    `/my-work/${managerStaffId}/team`,
    () => fetchMyTeam(managerStaffId),
    VIEW_LOGGED_OPTIONS,
  )
  return { team: data ?? null, isLoading, hasError: !!error }
}

export const useTeamMemberDetails = (
  managerStaffId: string,
  staffId: string | null,
) => {
  const { data, error, isLoading } = useSWR(
    staffId ? teamMemberDetailsKey(managerStaffId, staffId) : null,
    () => fetchTeamMemberDetails(managerStaffId, staffId!),
    VIEW_LOGGED_OPTIONS,
  )
  return { details: data ?? null, isLoading, hasError: !!error }
}

/** Loaded only while a goal's reports are open, since each read writes an access log line. */
export const useGoalReports = (key: string | null) => {
  const { data, error, isLoading, mutate } = useSWR(
    key,
    (url: string) => fetchGoalReports(url),
    VIEW_LOGGED_OPTIONS,
  )
  return { reports: data ?? null, isLoading, hasError: !!error, mutate }
}

export const useQuarterlyReview = (
  organizationId: string | null,
  quarter: string,
) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId ? quarterlyReviewKey(organizationId, quarter) : null,
    () =>
      organizationId ? fetchQuarterlyReview(organizationId, quarter) : null,
    VIEW_LOGGED_OPTIONS,
  )
  return { review: data ?? null, isLoading, hasError: !!error, mutate }
}

export const useLeadershipView = (
  organizationId: string | null,
  departmentId?: string,
) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId ? leadershipViewKey(organizationId, departmentId) : null,
    () =>
      organizationId ? fetchLeadershipView(organizationId, departmentId) : null,
    VIEW_LOGGED_OPTIONS,
  )
  return { view: data ?? null, isLoading, hasError: !!error, mutate }
}

const statusOf = (error: unknown) =>
  (error as { response?: { status?: number } })?.response?.status

/**
 * Runs a change and keeps the screen honest when it fails. A 409 means the data moved on,
 * and a network failure or AI timeout may still have saved on the server, so either way
 * the screen reloads instead of showing what it had.
 */
export const usePerformanceChange = <T>(cacheKey: string) => {
  const { mutate } = useSWRConfig()
  const [pending, setPending] = useState<string | null>(null)

  const updateCache = (change: (current: T) => T) =>
    mutate<T>(cacheKey, (current) => (current ? change(current) : current), {
      revalidate: false,
    })

  const run = async <R>(
    name: string,
    action: () => Promise<R>,
    failure: string,
  ): Promise<R | null> => {
    setPending(name)
    try {
      return await action()
    } catch (error) {
      notify('error', getErrorMessage(error, failure))
      const status = statusOf(error)
      if (status === undefined || status === 409 || status >= 500) {
        await mutate(cacheKey)
      }
      return null
    } finally {
      setPending(null)
    }
  }

  return { run, updateCache, pending }
}
