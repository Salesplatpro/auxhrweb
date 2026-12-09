import useSWR from 'swr'

import {
  cycleReviewKey,
  feedbackFormKey,
  fetchCycleReviewForm,
  fetchFeedbackForm,
} from '../services/reviewService'

/** Each read is written to the access log, so focus and reconnect don't refetch. */
const LOGGED = {
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  shouldRetryOnError: false,
} as const

export const useFeedbackForm = (base: string, month?: string) => {
  const { data, error, isLoading, mutate } = useSWR(
    feedbackFormKey(base, month),
    fetchFeedbackForm,
    { ...LOGGED, keepPreviousData: true },
  )
  return { form: data ?? null, isLoading, hasError: !!error, mutate }
}

export const useCycleReviewForm = (base: string) => {
  const { data, error, isLoading, mutate } = useSWR(
    cycleReviewKey(base),
    fetchCycleReviewForm,
    LOGGED,
  )
  return { form: data ?? null, isLoading, hasError: !!error, mutate }
}
