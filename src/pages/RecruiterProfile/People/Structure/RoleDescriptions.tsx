import React, { useEffect, useState } from 'react'
import useSWR from 'swr'

import { Alert } from '@/components/feedback/Alert'
import { TextArea } from '@/components/forms/TextArea'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Drawer } from '@/components/ui/Drawer/Drawer'
import { Spinner } from '@/components/ui/Spinner'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { useRoles } from '@/features/people/hooks/useStructure'
import { peoplePaths } from '@/features/people/paths'
import {
  approveRoleDescription,
  draftRoleDescription,
  fetchRoleDescription,
  roleDescriptionKey,
  saveRoleDescription,
} from '@/features/people/services/structureService'
import { JobRole } from '@/features/people/structureTypes'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './RoleDescriptions.module.scss'

const MAX_LENGTH = 20_000

const DescriptionDrawer: React.FC<{
  organizationId: string
  role: JobRole
  onClose: () => void
}> = ({ organizationId, role, onClose }) => {
  const key = roleDescriptionKey(organizationId, role.id)
  const { data, isLoading, mutate } = useSWR(key, fetchRoleDescription)
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState<'draft' | 'save' | 'approve' | null>(null)
  useEffect(() => {
    setBody(data?.body ?? '')
  }, [data])
  const changed = body.trim() !== (data?.body ?? '')

  const run = async (action: 'draft' | 'save' | 'approve') => {
    setBusy(action)
    try {
      if (action === 'draft') {
        setBody(await draftRoleDescription(organizationId, role.id))
        notify('success', 'Draft written. Edit it, then save.')
      } else if (action === 'save') {
        await mutate(
          await saveRoleDescription(
            organizationId,
            role.id,
            body.trim(),
            data?.version ?? null,
          ),
          { revalidate: false },
        )
        notify('success', 'Job description saved as a draft.')
      } else if (data) {
        await mutate(
          await approveRoleDescription(organizationId, role.id, data.version),
          { revalidate: false },
        )
        notify('success', 'Job description approved.')
      }
    } catch (error) {
      notify(
        'error',
        getErrorMessage(error, 'Something went wrong. Try again.'),
      )
    } finally {
      setBusy(null)
    }
  }

  return (
    <Drawer
      open
      size="lg"
      title={`${role.title} job description`}
      subtitle={[role.levelName, role.departmentName]
        .filter(Boolean)
        .join(', ')}
      onClose={onClose}
      footer={
        <div className={styles.actions}>
          <Button
            variant="outline"
            loading={busy === 'draft'}
            disabled={busy !== null}
            onClick={() => void run('draft')}>
            Draft with AI
          </Button>
          <Button
            variant="outline"
            loading={busy === 'save'}
            disabled={busy !== null || !changed || !body.trim()}
            onClick={() => void run('save')}>
            Save draft
          </Button>
          <Button
            variant="ink"
            loading={busy === 'approve'}
            disabled={
              busy !== null || changed || !data || data.status === 'approved'
            }
            onClick={() => void run('approve')}>
            Approve
          </Button>
        </div>
      }>
      {isLoading ? (
        <Spinner />
      ) : (
        <div className={styles.stack}>
          {data?.status === 'approved' && (
            <Alert variant="success">
              Approved by {data.approvedByName ?? 'HR'} on{' '}
              {formatDateOnly(data.approvedAt)}. Goal suggestions and linked job
              posts use it.
            </Alert>
          )}
          {data?.status === 'draft' && data.approvedAt && (
            <Alert variant="info">
              These changes are a draft. The version approved on{' '}
              {formatDateOnly(data.approvedAt)} stays in use until you approve
              this one.
            </Alert>
          )}
          <TextArea
            title="Job description"
            name="roleDescription"
            rows={16}
            maxLength={MAX_LENGTH}
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
        </div>
      )}
    </Drawer>
  )
}

/** PM-JD-01: a job description for each role, used when a person has none of their own. */
export const RoleDescriptions = () => {
  const { organizationId } = usePeopleAccess()
  const { roles, isLoading, hasError } = useRoles(organizationId)
  const [open, setOpen] = useState<JobRole | null>(null)

  const columns: ColumnDef<JobRole>[] = [
    {
      key: 'title',
      header: 'Role',
      render: (role) => <span className={styles.strong}>{role.title}</span>,
    },
    { key: 'level', header: 'Level', render: (role) => role.levelName },
    {
      key: 'department',
      header: 'Department',
      render: (role) => role.departmentName ?? 'Any',
    },
    { key: 'people', header: 'People', render: (role) => role.peopleCount },
    {
      key: 'action',
      header: '',
      align: 'right',
      render: (role) => (
        <Button variant="outline" size="sm" onClick={() => setOpen(role)}>
          Job description
        </Button>
      ),
    },
  ]

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'Levels', to: peoplePaths.levels },
          { label: 'Role job descriptions' },
        ]}
      />
      <PageHero
        compact
        title="Role job descriptions"
        lead="Write one job description per role. Once approved, it is used for anyone in the role without their own, and for job posts linked to the role."
      />
      {hasError ? (
        <EmptyState
          title="Couldn't load the roles"
          description="Something went wrong on our side. Refresh the page to try again."
        />
      ) : (
        <PagePanel flush>
          <DataTable
            columns={columns}
            data={roles}
            isLoading={isLoading}
            getRowKey={(role) => role.id}
            ariaLabel="Roles"
            showRowNumber={false}
            emptyState={
              <EmptyState
                title="No roles yet"
                description="Roles show here once your org chart has them."
              />
            }
          />
        </PagePanel>
      )}
      {open && organizationId && (
        <DescriptionDrawer
          organizationId={organizationId}
          role={open}
          onClose={() => setOpen(null)}
        />
      )}
    </PageShell>
  )
}
