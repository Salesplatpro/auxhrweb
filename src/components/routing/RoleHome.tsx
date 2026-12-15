import React from 'react'
import { Navigate } from 'react-router-dom'

import { usePermissions } from '@/features/organizations/hooks/usePermissions'
import { peoplePaths } from '@/features/people/paths'

/** Where a member whose role has no hiring lands instead of the hiring dashboard. */
const RoleHome: React.FC = () => {
  const { can } = usePermissions()
  if (can('peopleData')) return <Navigate to={peoplePaths.employees} replace />
  if (can('pay')) return <Navigate to={peoplePaths.payList} replace />
  if (can('performance', ['summary'])) {
    return <Navigate to={peoplePaths.quarterlyReview} replace />
  }
  return <Navigate to="/recruiterDashboard/company" replace />
}

export default RoleHome
