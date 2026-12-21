import React from 'react'
import useSWR from 'swr'

import { Button } from '@/components/ui/Button'
import { usePermissions } from '@/features/organizations/hooks/usePermissions'
import {
  fetchRoleDescriptionForJob,
  roleDescriptionForJobKey,
} from '@/features/people/services/structureService'
import { textToRichHtml } from '@/utils/jobText'
import { notify } from '@/utils/toastNotifications'

type RoleDescriptionButtonProps = {
  jobId: string
  onApply: (html: string) => void
}

export const RoleDescriptionButton = ({
  jobId,
  onApply,
}: RoleDescriptionButtonProps) => {
  const { organizationId } = usePermissions()
  const { data: description } = useSWR(
    organizationId ? roleDescriptionForJobKey(organizationId, jobId) : null,
    fetchRoleDescriptionForJob,
    { shouldRetryOnError: false },
  )
  if (!description) return null

  const apply = () => {
    onApply(textToRichHtml(description.body))
    notify(
      'success',
      `Job brief filled from the ${description.roleTitle} description`,
    )
  }

  return (
    <Button type="button" variant="secondary" size="sm" onClick={apply}>
      Use the role&apos;s description
    </Button>
  )
}
