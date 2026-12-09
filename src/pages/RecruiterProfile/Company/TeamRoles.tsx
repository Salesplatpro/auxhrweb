import React, { useState } from 'react'
import { BsThreeDotsVertical } from 'react-icons/bs'
import { HiOutlineLockClosed } from 'react-icons/hi2'
import { useNavigate } from 'react-router-dom'

import { PageHeaderTitle } from '@/components/layout/PageHeaderTitle'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { ColumnDef, DataTable, TableActions } from '@/components/ui/DataTable'
import { Dropdown } from '@/components/ui/Dropdown'
import { Pill } from '@/components/ui/Pill'
import { useMyOrganizations } from '@/features/organizations/hooks/useMyOrganizations'
import { useOrgRoles } from '@/features/organizations/hooks/useOrgRoles'
import {
  AREA_LABELS,
  AREAS,
  levelLabel,
} from '@/features/organizations/roles/roleLabels'
import { OrgRoleView } from '@/features/organizations/types'
import { useProfile } from '@/features/profile/hooks/useProfile'

import { RoleDrawer } from './RoleDrawer'
import styles from './TeamRoles.module.scss'

const COMPANY_PATH = '/recruiterDashboard/company'

const RULES = [
  {
    title: 'Every change of role is written to the activity log',
    detail: 'Who changed it, for whom, and when.',
    badge: 'Always on',
  },
  {
    title: 'Pay is hidden unless a role includes it',
    detail: "Managers see their team's goals and reports, never their pay.",
    badge: 'Always on',
  },
  {
    title: 'A person can only have one role',
    detail: 'Change the role to change what they can see.',
    badge: 'One role',
  },
]

export const TeamRoles = () => {
  const navigate = useNavigate()
  const { profile } = useProfile()
  const { organizations } = useMyOrganizations()
  const organization =
    organizations.find((org) => org.id === profile?.activeOrganizationId) ??
    null
  const isOwner = !!organization && organization.ownerId === profile?.id
  const { roles, levels, isLoading, isSaving, addRole, saveRole, removeRole } =
    useOrgRoles(isOwner ? organization.id : null)
  const [editing, setEditing] = useState<OrgRoleView | 'new' | null>(null)

  const columns: ColumnDef<OrgRoleView>[] = [
    {
      key: 'role',
      header: 'Role',
      render: (role) => (
        <div>
          <p className={styles.name}>{role.name}</p>
          {role.description && (
            <p className={styles.meta}>{role.description}</p>
          )}
        </div>
      ),
    },
    { key: 'people', header: 'People', render: (role) => role.people },
    ...AREAS.map(
      (area): ColumnDef<OrgRoleView> => ({
        key: area,
        header: AREA_LABELS[area],
        render: (role) => (
          <Pill
            size="sm"
            tone={role.permissions[area] === 'none' ? 'neutral' : 'brand'}>
            {levelLabel(role.permissions[area])}
          </Pill>
        ),
      }),
    ),
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (role) =>
        role.custom ? (
          <TableActions>
            <Dropdown
              trigger={
                <BsThreeDotsVertical aria-label={`Actions for ${role.name}`} />
              }
              items={[
                { label: 'Edit role', onClick: () => setEditing(role) },
                {
                  label: 'Remove role',
                  onClick: () => void removeRole(role.key),
                },
              ]}
            />
          </TableActions>
        ) : null,
    },
  ]

  return (
    <PageShell wide>
      <PageHeaderTitle
        breadcrumbs={[
          { label: 'Company', to: COMPANY_PATH },
          { label: 'Team roles' },
        ]}
        title="Team roles and permissions"
        description="Decide who can see and change what."
        actions={
          isOwner ? (
            <div className={styles.actions}>
              <Button variant="outline" onClick={() => setEditing('new')}>
                Add a role
              </Button>
              <Button onClick={() => navigate(`${COMPANY_PATH}#invite`)}>
                Invite someone
              </Button>
            </div>
          ) : undefined
        }
      />
      {!isOwner ? (
        <EmptyState
          icon={<HiOutlineLockClosed />}
          title="Only the company's owner can see this"
          description="Ask your company owner if your role needs to change."
        />
      ) : (
        <>
          <PagePanel
            flush
            title="Roles"
            hint="Each person has one role. Only the owner can change roles.">
            <DataTable
              columns={columns}
              data={roles}
              isLoading={isLoading}
              getRowKey={(role) => role.key}
              ariaLabel="Roles"
              allowOverflow
            />
          </PagePanel>
          <PagePanel title="Rules">
            <ul className={styles.rules}>
              {RULES.map((rule) => (
                <li key={rule.title} className={styles.rule}>
                  <div>
                    <p className={styles.name}>{rule.title}</p>
                    <p className={styles.meta}>{rule.detail}</p>
                  </div>
                  <Pill size="sm" tone="neutral">
                    {rule.badge}
                  </Pill>
                </li>
              ))}
            </ul>
          </PagePanel>
        </>
      )}
      {editing && levels && (
        <RoleDrawer
          role={editing === 'new' ? null : editing}
          levels={levels}
          isSaving={isSaving}
          onClose={() => setEditing(null)}
          onSave={(name, permissions) =>
            editing === 'new'
              ? addRole(name, permissions)
              : saveRole(editing.key, name, permissions)
          }
        />
      )}
    </PageShell>
  )
}
