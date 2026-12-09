import React, { useState } from 'react'
import { HiOutlineShieldCheck, HiOutlineUserPlus } from 'react-icons/hi2'

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { MultiSelect, Select } from '@/components/forms/Select'
import { PageHeaderTitle } from '@/components/layout/PageHeaderTitle'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Drawer } from '@/components/ui/Drawer/Drawer'
import { Pill } from '@/components/ui/Pill'
import { SegmentedControl } from '@/components/ui/SegmentedControl/SegmentedControl'
import { useHrAdmins } from '@/features/people/hooks/useHrAdmins'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import {
  HrAdmin,
  HrAdminsData,
  PEOPLE_CAPABILITIES,
  PeopleCapability,
} from '@/features/people/hrAdminTypes'
import { peoplePaths } from '@/features/people/paths'

import styles from './HrAdmins.module.scss'

const CAPABILITY_LABELS: Record<PeopleCapability, string> = {
  reports: 'Reports',
  goals: 'Goals',
  reminders: 'Reminders',
}

const KIND_LABELS: Record<HrAdmin['kind'], string> = {
  owner: 'Owner',
  admin: 'Admin',
  department: 'Department',
}

const LIMITS = [
  {
    title: 'See pay, shares or reviews outside their departments',
    detail: 'Blocked on every screen and export.',
  },
  {
    title: 'Change reporting lines across departments',
    detail: 'Only the owner or a full admin can.',
  },
  {
    title: 'Read the access log',
    detail: 'Only the owner can read it.',
  },
]

const canSee = (admin: HrAdmin) =>
  admin.departments === null
    ? 'Everyone'
    : admin.departments.length === 0
    ? 'Nobody, their departments were removed'
    : admin.departments
        .map(
          (department) =>
            `${department.name}, ${department.people} ${
              department.people === 1 ? 'person' : 'people'
            }`,
        )
        .join('; ')

const canDo = (admin: HrAdmin) => {
  if (admin.capabilities === null) return 'Everything'
  const labels = admin.capabilities.map((capability) =>
    CAPABILITY_LABELS[capability].toLowerCase(),
  )
  const text = labels.join(', ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

type Editing = { memberId: string | null; admin: HrAdmin | null }

const AdminDrawer: React.FC<{
  data: HrAdminsData
  editing: Editing
  isSaving: boolean
  onSave: (
    memberId: string,
    departmentIds: string[] | null,
    capabilities: PeopleCapability[],
  ) => void
  onRemove: (admin: HrAdmin) => void
  onClose: () => void
}> = ({ data, editing, isSaving, onSave, onRemove, onClose }) => {
  const admin = editing.admin
  const [memberId, setMemberId] = useState(editing.memberId ?? '')
  const [reach, setReach] = useState<'everyone' | 'departments'>(
    admin?.departments ? 'departments' : 'everyone',
  )
  const [departmentIds, setDepartmentIds] = useState<string[]>(
    admin?.departments?.map((department) => department.id) ?? [],
  )
  const [capabilities, setCapabilities] = useState<PeopleCapability[]>(
    admin?.capabilities ?? [...PEOPLE_CAPABILITIES],
  )

  const missing =
    !memberId ||
    capabilities.length === 0 ||
    (reach === 'departments' && departmentIds.length === 0)

  return (
    <Drawer
      open
      onClose={onClose}
      title={admin ? `Change ${admin.name}` : 'Add an admin'}
      subtitle="Choose who they can see and what they can do."
      footer={
        <div className={styles.footer}>
          {admin && (
            <Button
              variant="outline"
              onClick={() => onRemove(admin)}
              disabled={isSaving}>
              Remove admin
            </Button>
          )}
          <Button
            loading={isSaving}
            disabled={missing}
            onClick={() =>
              onSave(
                memberId,
                reach === 'everyone' ? null : departmentIds,
                capabilities,
              )
            }>
            Save admin
          </Button>
        </div>
      }>
      <div className={styles.form}>
        {!admin && (
          <Select
            label="Person"
            placeholder="Choose a teammate"
            options={data.candidates.map((candidate) => ({
              value: candidate.memberId,
              label: candidate.name,
              description: candidate.title ?? undefined,
            }))}
            value={memberId}
            onChange={setMemberId}
            searchable
          />
        )}
        <div className={styles.field}>
          <span className={styles.label}>Can see</span>
          <SegmentedControl
            label="Can see"
            options={[
              { value: 'everyone', label: 'Everyone' },
              { value: 'departments', label: 'Some departments' },
            ]}
            value={[reach]}
            onChange={([value]) =>
              setReach(value === 'departments' ? 'departments' : 'everyone')
            }
          />
        </div>
        {reach === 'departments' && (
          <MultiSelect
            label="Departments"
            placeholder="Choose departments"
            options={data.departments.map((department) => ({
              value: department.id,
              label: department.name,
              description: `${department.people} ${
                department.people === 1 ? 'person' : 'people'
              }`,
            }))}
            value={departmentIds}
            onChange={setDepartmentIds}
            searchable
          />
        )}
        <div className={styles.field}>
          <span className={styles.label}>Can do</span>
          <SegmentedControl
            label="Can do"
            multiple
            options={PEOPLE_CAPABILITIES.map((capability) => ({
              value: capability,
              label: CAPABILITY_LABELS[capability],
            }))}
            value={capabilities}
            onChange={(values) =>
              setCapabilities(
                PEOPLE_CAPABILITIES.filter((capability) =>
                  values.includes(capability),
                ),
              )
            }
          />
          {capabilities.length === 0 && (
            <span className={styles.hint}>
              Choose at least one thing they can do.
            </span>
          )}
        </div>
      </div>
    </Drawer>
  )
}

/** PMS-53: the owner decides who acts on People data, over which departments, doing what. */
export const HrAdmins = () => {
  const { organizationId } = usePeopleAccess()
  const { data, isLoading, hasError, isSaving, save, remove } =
    useHrAdmins(organizationId)
  const [editing, setEditing] = useState<Editing | null>(null)
  const [removing, setRemoving] = useState<HrAdmin | null>(null)

  const columns: ColumnDef<HrAdmin>[] = [
    {
      key: 'person',
      header: 'Person',
      render: (admin) => <span className={styles.strong}>{admin.name}</span>,
    },
    { key: 'role', header: 'Role', render: (admin) => admin.title ?? '' },
    { key: 'see', header: 'Can see', render: canSee },
    { key: 'do', header: 'Can do', render: canDo },
    {
      key: 'kind',
      header: '',
      render: (admin) => (
        <Pill
          tone={admin.kind === 'department' ? 'brand' : 'neutral'}
          size="sm">
          {KIND_LABELS[admin.kind]}
        </Pill>
      ),
    },
  ]

  return (
    <PageShell wide>
      <PageHeaderTitle
        breadcrumbs={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'HR admins' },
        ]}
        title="HR admins"
        description="Give an admin rights over only some departments, and choose what they can do."
        actions={
          <Button
            icon={<HiOutlineUserPlus />}
            disabled={!data || data.candidates.length === 0}
            onClick={() => setEditing({ memberId: null, admin: null })}>
            Add an admin
          </Button>
        }
      />

      {hasError ? (
        <EmptyState
          title="Couldn't load your admins"
          description="Something went wrong on our side. Refresh the page to try again."
        />
      ) : (
        <div className={styles.stack}>
          <PagePanel flush title="Admins">
            <DataTable
              columns={columns}
              data={data?.admins ?? []}
              isLoading={isLoading}
              getRowKey={(admin) => admin.userId}
              ariaLabel="Admins"
              showRowNumber={false}
              variant="plain"
              stackOnMobile
              onRowClick={(admin) =>
                admin.kind !== 'owner' && admin.memberId
                  ? setEditing({ memberId: admin.memberId, admin })
                  : undefined
              }
              emptyState={
                <EmptyState
                  icon={<HiOutlineShieldCheck />}
                  title="No admins yet"
                  description="Add a teammate to share People work."
                />
              }
            />
          </PagePanel>

          <PagePanel title="What a department admin cannot do">
            <ul className={styles.limits}>
              {LIMITS.map((limit) => (
                <li key={limit.title}>
                  <div>
                    <span className={styles.strong}>{limit.title}</span>
                    <span className={styles.hint}>{limit.detail}</span>
                  </div>
                  <Pill tone="neutral" size="sm">
                    Always
                  </Pill>
                </li>
              ))}
            </ul>
          </PagePanel>
        </div>
      )}

      {editing && data && (
        <AdminDrawer
          data={data}
          editing={editing}
          isSaving={isSaving}
          onClose={() => setEditing(null)}
          onRemove={(admin) => setRemoving(admin)}
          onSave={async (memberId, departmentIds, capabilities) => {
            if (await save(memberId, { departmentIds, capabilities })) {
              setEditing(null)
            }
          }}
        />
      )}

      <ConfirmDialog
        open={!!removing}
        title={`Remove ${removing?.name ?? 'this admin'}?`}
        message="They lose every right in People straight away. You can add them again later."
        confirmLabel="Remove admin"
        variant="danger"
        isConfirming={isSaving}
        onCancel={() => setRemoving(null)}
        onConfirm={async () => {
          if (removing?.memberId && (await remove(removing.memberId))) {
            setRemoving(null)
            setEditing(null)
          }
        }}
      />
    </PageShell>
  )
}
