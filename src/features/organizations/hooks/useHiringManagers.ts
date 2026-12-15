import useSWR from 'swr'

import {
  fetchHiringManagers,
  hiringManagersKey,
} from '../services/organizationService'
import { usePermissions } from './usePermissions'

/** Only people who manage every job pick a job's hiring manager. */
export const useHiringManagers = () => {
  const { organizationId, can } = usePermissions()
  const canChoose = !!organizationId && can('jobs', ['all'])
  const { data } = useSWR(
    canChoose ? hiringManagersKey(organizationId) : null,
    () => fetchHiringManagers(organizationId!),
    { shouldRetryOnError: false },
  )
  return { canChoose, options: data ?? [] }
}
