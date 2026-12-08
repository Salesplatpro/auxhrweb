import useSWR from 'swr'

import {
  fetchGoalCycle,
  fetchGoalCycles,
  fetchGoalHistory,
  fetchGoalTree,
  fetchLinkOptions,
  fetchMyGoals,
  fetchScopedCycleGoals,
  fetchTeamGoals,
  goalCycleKey,
  goalCyclesKey,
  goalTreeKey,
  myGoalsKey,
  scopedCycleGoalsKey,
  teamGoalsKey,
} from '../services/goalService'

const quiet = { revalidateOnFocus: false }

export const useGoalCycles = (organizationId: string | null) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId ? goalCyclesKey(organizationId) : null,
    () => fetchGoalCycles(organizationId!),
    quiet,
  )
  return { cycles: data ?? [], isLoading, hasError: !!error, mutate }
}

export const useGoalCycle = (
  organizationId: string | null,
  cycleId: string | null,
) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId && cycleId ? goalCycleKey(organizationId, cycleId) : null,
    () => fetchGoalCycle(organizationId!, cycleId!),
    quiet,
  )
  return { cycle: data ?? null, isLoading, hasError: !!error, mutate }
}

export const useGoalTree = (
  organizationId: string | null,
  cycleId: string | null,
  filter: { departmentId: string | null; status: string },
) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId && cycleId
      ? goalTreeKey(organizationId, cycleId, filter)
      : null,
    fetchGoalTree,
    { ...quiet, keepPreviousData: true },
  )
  return { tree: data ?? null, isLoading, hasError: !!error, mutate }
}

export const useMyGoals = (staffId: string | null) => {
  const { data, error, isLoading, mutate } = useSWR(
    staffId ? myGoalsKey(staffId) : null,
    () => fetchMyGoals(staffId!),
    quiet,
  )
  return { data: data ?? null, isLoading, hasError: !!error, mutate }
}

export const useLinkOptions = (staffId: string | null, enabled: boolean) => {
  const { data, isLoading } = useSWR(
    staffId && enabled ? `${myGoalsKey(staffId)}/link-options` : null,
    () => fetchLinkOptions(staffId!),
    quiet,
  )
  return {
    parents: data?.parents ?? [],
    priorities: data?.priorities ?? [],
    isLoading,
  }
}

export const useGoalHistory = (key: string | null) => {
  const { data, error, isLoading } = useSWR(key, fetchGoalHistory, quiet)
  return { history: data ?? null, isLoading, hasError: !!error }
}

export const useTeamGoals = (
  managerStaffId: string | null,
  status: 'waiting' | 'approved' | 'all',
) => {
  const { data, error, isLoading, mutate } = useSWR(
    managerStaffId ? teamGoalsKey(managerStaffId, status) : null,
    fetchTeamGoals,
    { ...quiet, keepPreviousData: true },
  )
  return { data: data ?? null, isLoading, hasError: !!error, mutate }
}

export const useScopedCycleGoals = (base: string | null) => {
  const { data, error, isLoading, mutate } = useSWR(
    base ? scopedCycleGoalsKey(base) : null,
    fetchScopedCycleGoals,
    quiet,
  )
  return { data: data ?? null, isLoading, hasError: !!error, mutate }
}
