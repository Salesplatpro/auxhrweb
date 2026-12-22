import useSWR from 'swr'

import {
  fetchRevenueComparison,
  revenueComparisonKey,
} from '../services/revenueService'

/** Each read is written to the access log, so focus and reconnect don't refetch. */
export const useRevenueComparison = (
  organizationId: string | null,
  quarter: string,
) => {
  const key = organizationId
    ? revenueComparisonKey(organizationId, quarter)
    : null
  const { data, error, isLoading, mutate } = useSWR(
    key,
    fetchRevenueComparison,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      shouldRetryOnError: false,
    },
  )
  return { key, comparison: data ?? null, isLoading, hasError: !!error, mutate }
}
