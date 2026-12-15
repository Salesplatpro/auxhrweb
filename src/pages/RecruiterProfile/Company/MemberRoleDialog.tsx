import React, { useState } from 'react'

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { Select } from '@/components/forms/Select'
import { useOrgRoles } from '@/features/organizations/hooks/useOrgRoles'
import { OrganizationMember } from '@/features/organizations/types'

interface MemberRoleDialogProps {
  organizationId: string
  member: OrganizationMember
  name: string
  onClose: () => void
}

export const MemberRoleDialog: React.FC<MemberRoleDialogProps> = ({
  organizationId,
  member,
  name,
  onClose,
}) => {
  const { roles, isLoading, isSaving, assignRole } = useOrgRoles(organizationId)
  const [role, setRole] = useState(member.accessRole ?? 'recruiter')

  const options = roles
    .filter((option) => option.key !== 'owner')
    .map((option) => ({
      value: option.key,
      label: option.name,
      description: option.description ?? undefined,
    }))

  const save = async () => {
    if (await assignRole(member.id, role)) onClose()
  }

  return (
    <ConfirmDialog
      open
      title={`Role for ${name}`}
      description="Each person has one role. It decides what they can see and change."
      confirmLabel="Save"
      variant="ink"
      isConfirming={isSaving}
      onConfirm={() => void save()}
      onCancel={onClose}>
      <Select
        label="Role"
        name="memberRole"
        value={role}
        options={options}
        isLoading={isLoading}
        onChange={setRole}
      />
    </ConfirmDialog>
  )
}
