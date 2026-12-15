import useSWR from 'swr'

import { fetchMyData, myDataKey } from '../services/myDataService'
import { VIEW_LOGGED_OPTIONS } from './usePerformance'

export const useMyData = (staffId: string) => {
  const { data, error, isLoading } = useSWR(
    myDataKey(staffId),
    () => fetchMyData(staffId),
    VIEW_LOGGED_OPTIONS,
  )
  return { data: data ?? null, isLoading, hasError: !!error }
}
