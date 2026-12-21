import useSWR from 'swr'

import { fetchImportJob } from '../services/peopleService'
import { PeopleImportJob } from '../types'

const IMPORT_POLL_MS = 2000

/** Polls a background import until it is done or has failed. */
export const useImportJob = (key: string | null) => {
  const { data, error } = useSWR(key, fetchImportJob, {
    refreshInterval: (job?: PeopleImportJob) =>
      job?.status === 'queued' ? IMPORT_POLL_MS : 0,
  })
  return { job: data ?? null, hasError: !!error }
}
