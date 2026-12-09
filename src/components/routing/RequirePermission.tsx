import React from 'react'
import { HiOutlineLockClosed } from 'react-icons/hi2'
import { Outlet } from 'react-router-dom'

import { PageShell } from '@/components/layout/PageShell'
import { EmptyState } from '@/components/ui'
import { Spinner } from '@/components/ui/Spinner'
import { usePermissions } from '@/features/organizations/hooks/usePermissions'
import { AREA_LABELS } from '@/features/organizations/roles/roleLabels'
import { AccessArea, AccessLevel } from '@/features/organizations/types'

interface RequirePermissionProps {
  area: AccessArea
  /** The levels that open these pages; any level but "No" when left out. */
  levels?: AccessLevel[]
  /** Shown instead of the "no access" message, such as a redirect. */
  fallback?: React.ReactNode
}

const RequirePermission: React.FC<RequirePermissionProps> = ({
  area,
  levels,
  fallback,
}) => {
  const { isLoading, can } = usePermissions()

  if (isLoading) {
    return <Spinner fullPage />
  }

  if (can(area, levels)) {
    return <Outlet />
  }

  if (fallback) {
    return <>{fallback}</>
  }

  return (
    <PageShell>
      <EmptyState
        icon={<HiOutlineLockClosed />}
        title={`Your role doesn't include ${AREA_LABELS[area].toLowerCase()}`}
        description="Ask your company owner to change your role."
      />
    </PageShell>
  )
}

export default RequirePermission
