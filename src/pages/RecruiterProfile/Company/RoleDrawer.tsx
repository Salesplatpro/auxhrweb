import React, { useState } from 'react'

import { TextInput } from '@/components/forms'
import { Select } from '@/components/forms/Select'
import { Button } from '@/components/ui'
import { Drawer } from '@/components/ui/Drawer/Drawer'
import {
  AREA_LABELS,
  AREAS,
  levelLabel,
} from '@/features/organizations/roles/roleLabels'
import {
  AccessArea,
  AccessLevel,
  OrgRoleView,
  RolePermissions,
} from '@/features/organizations/types'

import styles from './TeamRoles.module.scss'

const MAX_ROLE_NAME = 60

const NEW_ROLE: RolePermissions = {
  jobs: 'own',
  candidates: 'own',
  peopleData: 'none',
  pay: 'none',
  performance: 'none',
  billing: 'none',
}

interface RoleDrawerProps {
  role: OrgRoleView | null
  levels: Record<AccessArea, AccessLevel[]>
  isSaving: boolean
  onSave: (name: string, permissions: RolePermissions) => Promise<boolean>
  onClose: () => void
}

export const RoleDrawer: React.FC<RoleDrawerProps> = ({
  role,
  levels,
  isSaving,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(role?.name ?? '')
  const [permissions, setPermissions] = useState<RolePermissions>(
    role?.permissions ?? NEW_ROLE,
  )

  const submit = async () => {
    if (await onSave(name.trim(), permissions)) onClose()
  }

  return (
    <Drawer
      open
      onClose={onClose}
      title={role ? `Edit ${role.name}` : 'Add a role'}
      subtitle="Choose what people with this role can see and change."
      actions={
        <Button
          type="button"
          loading={isSaving}
          disabled={!name.trim()}
          onClick={() => void submit()}>
          {role ? 'Save role' : 'Add role'}
        </Button>
      }>
      <div className={styles.form}>
        <TextInput
          title="Role name"
          label="Role name"
          name="role-name"
          value={name}
          maxLength={MAX_ROLE_NAME}
          onChange={(event) => setName(event.target.value)}
          required
        />
        {AREAS.map((area) => (
          <Select
            key={area}
            label={AREA_LABELS[area]}
            name={`role-${area}`}
            value={permissions[area]}
            options={levels[area].map((level) => ({
              value: level,
              label: levelLabel(level),
            }))}
            onChange={(value) =>
              setPermissions((current) => ({
                ...current,
                [area]: value as AccessLevel,
              }))
            }
          />
        ))}
        <p className={styles.note}>
          People data for everyone comes with performance for everyone, and a
          department role sees pay and performance for its departments only.
        </p>
      </div>
    </Drawer>
  )
}
