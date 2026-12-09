import { useState } from 'react'
import useSWR, { useSWRConfig } from 'swr'

import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import {
  createRole,
  deleteRole,
  fetchRoles,
  rolesKey,
  setMemberRole,
  updateRole,
} from '../services/organizationService'
import { RolePermissions } from '../types'
import { organizationMembersKey } from './useOrganizationMembers'

export const useOrgRoles = (organizationId: string | null) => {
  const { mutate: mutateKey } = useSWRConfig()
  const { data, isLoading, error, mutate } = useSWR(
    organizationId ? rolesKey(organizationId) : null,
    () => (organizationId ? fetchRoles(organizationId) : null),
    { shouldRetryOnError: false },
  )
  const [isSaving, setIsSaving] = useState(false)

  const run = async (
    action: () => Promise<unknown>,
    success: string,
  ): Promise<boolean> => {
    if (!organizationId) return false
    setIsSaving(true)
    try {
      await action()
      await Promise.all([
        mutate(),
        mutateKey(organizationMembersKey(organizationId)),
      ])
      notify('success', success)
      return true
    } catch (err) {
      notify('error', getErrorMessage(err, 'Something went wrong. Try again.'))
      return false
    } finally {
      setIsSaving(false)
    }
  }

  return {
    roles: data?.roles ?? [],
    levels: data?.levels ?? null,
    isLoading,
    error,
    isSaving,
    addRole: (name: string, permissions: RolePermissions) =>
      run(
        () => createRole(organizationId!, { name, permissions }),
        'Role added',
      ),
    saveRole: (roleId: string, name: string, permissions: RolePermissions) =>
      run(
        () => updateRole(organizationId!, roleId, { name, permissions }),
        'Role saved',
      ),
    removeRole: (roleId: string) =>
      run(() => deleteRole(organizationId!, roleId), 'Role removed'),
    assignRole: (memberId: string, role: string) =>
      run(() => setMemberRole(organizationId!, memberId, role), 'Role changed'),
  }
}
