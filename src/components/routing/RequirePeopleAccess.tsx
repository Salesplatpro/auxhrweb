import React from 'react'
import { Outlet } from 'react-router-dom'

import { Spinner } from '@/components/ui/Spinner'
import { NoPeopleAccess } from '@/features/people/components/NoPeopleAccess'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { PeopleCapability } from '@/features/people/hrAdminTypes'

interface RequirePeopleAccessProps {
  /**
   * any: an assigned teammate is enough.
   * scoped: HR work a department HR admin may do inside their departments.
   * manage: company-wide tasks, for full HR admins and the creator.
   * creator: pay, benefits, contracts and the access log.
   */
  level?: 'any' | 'scoped' | 'manage' | 'creator'
  /** PMS-53: the right an admin also needs: reports, goals or reminders. */
  capability?: PeopleCapability
}

const RequirePeopleAccess: React.FC<RequirePeopleAccessProps> = ({
  level = 'any',
  capability,
}) => {
  const {
    isLoading,
    isOwner,
    canManagePeople,
    isDepartmentAdmin,
    hasPeopleAccess,
    capabilities,
  } = usePeopleAccess()

  if (isLoading) {
    return <Spinner fullPage />
  }

  const allowed =
    {
      any: hasPeopleAccess,
      scoped: canManagePeople,
      manage: canManagePeople && !isDepartmentAdmin,
      creator: isOwner,
    }[level] &&
    (!capability || capabilities.includes(capability))

  return allowed ? <Outlet /> : <NoPeopleAccess />
}

export default RequirePeopleAccess
