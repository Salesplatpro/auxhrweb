import useSWR from 'swr'

import {
  capacityForecastKey,
  fetchCapacityForecast,
} from '../services/capacityService'

/** Each read is written to the access log, so focus and reconnect don't refetch. */
export const useCapacityForecast = (organizationId: string | null) => {
  const { data, error, isLoading } = useSWR(
    organizationId ? capacityForecastKey(organizationId) : null,
    fetchCapacityForecast,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      shouldRetryOnError: false,
    },
  )
  return { forecast: data ?? null, isLoading, hasError: !!error }
}
