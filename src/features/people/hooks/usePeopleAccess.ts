import useSWR from 'swr'

import { useProfile } from '@/features/profile/hooks/useProfile'

import { PEOPLE_CAPABILITIES } from '../hrAdminTypes'
import { fetchPeopleRights, peopleRightsKey } from '../services/hrAdminService'
import { fetchPeopleAccess } from '../services/peopleService'
import { peopleAccessKey } from './useStaffData'

export const usePeopleAccess = () => {
  const { profile, isLoading: isProfileLoading } = useProfile()
  const organizationId = profile?.activeOrganizationId ?? null

  const { data, isLoading } = useSWR(
    organizationId ? peopleAccessKey(organizationId) : null,
    () => (organizationId ? fetchPeopleAccess(organizationId) : null),
  )

  const canManagePeople = data?.canManagePeople ?? false
  const assignedCount = data?.assignedCount ?? 0
  const needsRights = !!organizationId && canManagePeople && !data?.isOwner
  const { data: rights, isLoading: isRightsLoading } = useSWR(
    needsRights ? peopleRightsKey(organizationId) : null,
    () => (organizationId ? fetchPeopleRights(organizationId) : null),
  )
  const departmentIds = needsRights ? rights?.departmentIds ?? null : null
  const isDepartmentAdmin = departmentIds !== null

  return {
    organizationId,
    isLoading:
      isProfileLoading || isLoading || (needsRights && isRightsLoading),
    isOwner: data?.isOwner ?? false,
    canManagePeople,
    assignedCount,
    ownerFirstName: data?.ownerFirstName ?? null,
    accessRequested: data?.accessRequested ?? false,
    hasPeopleAccess: canManagePeople || assignedCount > 0,
    /** PMS-53: limited to some departments, so company-wide People pages are closed. */
    isDepartmentAdmin,
    departmentIds,
    capabilities: needsRights
      ? rights?.capabilities ?? PEOPLE_CAPABILITIES
      : canManagePeople
      ? PEOPLE_CAPABILITIES
      : [],
  }
}
