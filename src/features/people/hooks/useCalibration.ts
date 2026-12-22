import useSWR from 'swr'

import {
  calibrationKey,
  changesKey,
  fetchCalibration,
  fetchChanges,
  fetchManagerPeople,
  managerPeopleKey,
} from '../services/calibrationService'

/** Each person listed is written to the access log, so focus and reconnect don't refetch. */
const LOGGED = {
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  shouldRetryOnError: false,
} as const

export const useCalibration = (
  base: string | null,
  departmentId: string | null,
  compareWith: string | null,
) => {
  const { data, error, isLoading, mutate } = useSWR(
    base ? calibrationKey(base, departmentId, compareWith) : null,
    fetchCalibration,
    { ...LOGGED, keepPreviousData: true },
  )
  return { view: data ?? null, isLoading, error, mutate }
}

export const useManagerPeople = (
  base: string | null,
  managerId: string | null | undefined,
) => {
  const { data, error, isLoading, mutate } = useSWR(
    base && managerId !== undefined ? managerPeopleKey(base, managerId) : null,
    fetchManagerPeople,
    LOGGED,
  )
  return { people: data?.people ?? [], isLoading, hasError: !!error, mutate }
}

export const useRatingChanges = (base: string | null, enabled: boolean) => {
  const { data, error, isLoading } = useSWR(
    base && enabled ? changesKey(base) : null,
    fetchChanges,
    LOGGED,
  )
  return { changes: data?.changes ?? [], isLoading, hasError: !!error }
}
