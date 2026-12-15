import useSWRMutation from 'swr/mutation'

import {
  ApplicationDecision,
  bulkUpdateApplicationStatus,
  DecisionEmail,
} from '../services/applicationService'

interface BulkUpdateArgs {
  applicationIds: string[]
  status: ApplicationDecision
  email?: DecisionEmail
}

export const useBulkUpdateApplicationStatus = () => {
  const { trigger, isMutating } = useSWRMutation(
    '/applications/status',
    async (_key, { arg }: { arg: BulkUpdateArgs }) =>
      bulkUpdateApplicationStatus(arg.applicationIds, arg.status, arg.email),
  )

  return { bulkUpdateStatus: trigger, isBulkUpdating: isMutating }
}
