import useSWR from 'swr'

import { useProfile } from '@/features/profile/hooks/useProfile'

import {
  fetchMyPermissions,
  permissionsKey,
} from '../services/organizationService'
import { AccessArea, AccessLevel } from '../types'

const REACHING_LEVELS: AccessLevel[] = [
  'all',
  'own',
  'department',
  'team',
  'read',
  'summary',
]

/**
 * What the signed-in person's role allows in their active company. With no company yet,
 * nothing is held back, as before roles existed.
 */
export const usePermissions = () => {
  const { profile, isLoading: isProfileLoading } = useProfile()
  const organizationId = profile?.activeOrganizationId ?? null
  const { data, isLoading } = useSWR(
    organizationId ? permissionsKey(organizationId) : null,
    () => (organizationId ? fetchMyPermissions(organizationId) : null),
    { shouldRetryOnError: false },
  )

  const levelOf = (area: AccessArea): AccessLevel =>
    data?.permissions?.[area] ?? 'all'

  const can = (
    area: AccessArea,
    allowed: AccessLevel[] = REACHING_LEVELS,
  ): boolean => allowed.includes(levelOf(area))

  return {
    organizationId,
    isLoading: isProfileLoading || (!!organizationId && isLoading),
    role: data?.role ?? null,
    isOwner: data?.isOwner ?? false,
    levelOf,
    can,
  }
}
