import useSWR from 'swr'

import {
  addLeave,
  fetchLeave,
  leaveKey,
  removeLeave,
} from '../services/leaveService'

export const useLeave = (organizationId: string, staffId: string) => {
  const { data, error, isLoading, mutate } = useSWR(
    leaveKey(organizationId, staffId),
    fetchLeave,
  )

  return {
    leave: data ?? [],
    isLoading,
    hasError: !!error,
    add: async (period: { startsOn: string; endsOn: string }) => {
      await addLeave(organizationId, staffId, period)
      await mutate()
    },
    remove: async (leaveId: string) => {
      await removeLeave(organizationId, staffId, leaveId)
      await mutate()
    },
  }
}
