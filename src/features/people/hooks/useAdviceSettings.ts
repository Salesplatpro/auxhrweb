import useSWR from 'swr'

import {
  adviceSettingsKey,
  coachedPersonKey,
  coachingKey,
  fetchAdviceSettings,
  fetchCoachedPerson,
  fetchCoaching,
} from '../services/adviceService'

export const useAdviceSettings = (organizationId: string | null) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId ? adviceSettingsKey(organizationId) : null,
    fetchAdviceSettings,
  )
  return { settings: data ?? null, isLoading, hasError: !!error, mutate }
}

/** Each read is written to the access log, so focus and reconnect don't refetch. */
const LOGGED = {
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  shouldRetryOnError: false,
} as const

export const useCoaching = (organizationId: string | null) => {
  const { data, error, isLoading } = useSWR(
    organizationId ? coachingKey(organizationId) : null,
    fetchCoaching,
    LOGGED,
  )
  return { people: data ?? [], isLoading, hasError: !!error }
}

export const useCoachedPerson = (
  organizationId: string | null,
  staffId: string | undefined,
) => {
  const { data, error, isLoading } = useSWR(
    organizationId && staffId
      ? coachedPersonKey(organizationId, staffId)
      : null,
    fetchCoachedPerson,
    LOGGED,
  )
  return { read: data ?? null, isLoading, hasError: !!error }
}
