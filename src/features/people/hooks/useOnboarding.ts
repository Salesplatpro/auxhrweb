import { useState } from 'react'
import useSWR from 'swr'

import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import { ListFilter, OnboardingPlan } from '../onboardingTypes'
import {
  checkinKey,
  fetchCheckinForm,
  fetchMyPlan,
  fetchOnboardingList,
  fetchPlan,
  fetchRecordCheck,
  fetchTemplates,
  myPlanKey,
  onboardingListKey,
  recordCheckKey,
  templatesKey,
} from '../services/onboardingService'
import { isNotFound } from '../utils/isForbidden'
import { VIEW_LOGGED_OPTIONS } from './usePerformance'

export const useTemplates = (organizationId: string | null) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId ? templatesKey(organizationId) : null,
    fetchTemplates,
    { revalidateOnFocus: false },
  )
  return { data: data ?? null, isLoading, hasError: !!error, mutate }
}

export const useOnboardingList = (
  organizationId: string | null,
  filter: ListFilter,
  q: string,
  offset: number,
  limit: number,
) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId
      ? onboardingListKey(organizationId, filter, q, offset, limit)
      : null,
    fetchOnboardingList,
    { keepPreviousData: true },
  )
  return { list: data ?? null, isLoading, hasError: !!error, mutate }
}

/** Every read is written to the access log, so focus and reconnect don't refetch. */
export const usePlan = (base: string | null) => {
  const { data, error, isLoading, mutate } = useSWR(
    base,
    fetchPlan,
    VIEW_LOGGED_OPTIONS,
  )
  return {
    plan: data?.plan ?? null,
    canStart: data?.canStart ?? false,
    isLoading,
    hasError: !!error,
    isNotFound: isNotFound(error),
    mutate,
  }
}

export const useMyPlan = (staffId: string) => {
  const { data, error, isLoading, mutate } = useSWR(
    myPlanKey(staffId),
    fetchMyPlan,
    { revalidateOnFocus: false, shouldRetryOnError: false },
  )
  return {
    plan: data ?? null,
    isLoading,
    hasError: !!error && !isNotFound(error),
    isNotSent: isNotFound(error),
    mutate,
  }
}

export const useCheckinForm = (base: string, day: number) => {
  const { data, error, isLoading, mutate } = useSWR(
    checkinKey(base, day),
    fetchCheckinForm,
    VIEW_LOGGED_OPTIONS,
  )
  return { form: data ?? null, isLoading, hasError: !!error, mutate }
}

export const useRecordCheck = (
  organizationId: string | null,
  staffId: string | null,
) => {
  const { data, error, isLoading } = useSWR(
    organizationId && staffId ? recordCheckKey(organizationId, staffId) : null,
    fetchRecordCheck,
    VIEW_LOGGED_OPTIONS,
  )
  return { record: data ?? null, isLoading, hasError: !!error }
}

/**
 * Runs one plan change, shows its error, and puts the returned plan in the cache
 * so the screen updates without reading the plan (and logging a view) again.
 */
export const usePlanChange = (
  onPlan: (plan: OnboardingPlan) => void | Promise<unknown>,
) => {
  const [isSaving, setIsSaving] = useState(false)
  const run = async (
    change: () => Promise<OnboardingPlan>,
    failure: string,
    success?: string,
  ): Promise<OnboardingPlan | null> => {
    setIsSaving(true)
    try {
      const plan = await change()
      await onPlan(plan)
      if (success) notify('success', success)
      return plan
    } catch (error) {
      notify('error', getErrorMessage(error, failure))
      return null
    } finally {
      setIsSaving(false)
    }
  }
  return { run, isSaving }
}
