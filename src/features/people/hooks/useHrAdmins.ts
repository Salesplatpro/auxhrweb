import { useState } from 'react'
import useSWR from 'swr'

import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import { HrAdminInput } from '../hrAdminTypes'
import {
  fetchHrAdmins,
  hrAdminsKey,
  removeHrAdmin,
  saveHrAdmin,
} from '../services/hrAdminService'

export const useHrAdmins = (organizationId: string | null) => {
  const { data, error, isLoading, mutate } = useSWR(
    organizationId ? hrAdminsKey(organizationId) : null,
    () => (organizationId ? fetchHrAdmins(organizationId) : null),
  )
  const [isSaving, setIsSaving] = useState(false)

  const run = async (
    work: (orgId: string) => ReturnType<typeof fetchHrAdmins>,
    done: string,
    failed: string,
  ) => {
    if (!organizationId) return false
    setIsSaving(true)
    try {
      await mutate(await work(organizationId), { revalidate: false })
      notify('success', done)
      return true
    } catch (err) {
      notify('error', getErrorMessage(err, failed))
      return false
    } finally {
      setIsSaving(false)
    }
  }

  return {
    data: data ?? null,
    isLoading,
    hasError: !!error,
    isSaving,
    save: (memberId: string, input: HrAdminInput) =>
      run(
        (orgId) => saveHrAdmin(orgId, memberId, input),
        'Admin saved',
        'Could not save this admin',
      ),
    remove: (memberId: string) =>
      run(
        (orgId) => removeHrAdmin(orgId, memberId),
        'Admin removed',
        'Could not remove this admin',
      ),
  }
}
