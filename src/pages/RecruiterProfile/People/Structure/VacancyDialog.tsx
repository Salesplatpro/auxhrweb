import React, { useState } from 'react'

import { Alert } from '@/components/feedback/Alert'
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { Select } from '@/components/forms/Select'
import { useStaffOptions } from '@/features/people/hooks/useStaffData'
import { useLinkableJobs, useRoles } from '@/features/people/hooks/useStructure'
import { createVacancy } from '@/features/people/services/structureService'
import { plural } from '@/features/people/utils/ladder'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

const NONE = '__none__'

/** PMS-30: a role keeps its place in the chart until someone is hired into it. */
export const VacancyDialog: React.FC<{
  open: boolean
  organizationId: string
  onClose: () => void
  onSaved: () => void
}> = ({ open, organizationId, onClose, onSaved }) => {
  const { roles } = useRoles(open ? organizationId : null)
  const { options: people } = useStaffOptions(organizationId, { enabled: open })
  const { jobs } = useLinkableJobs(organizationId, open)
  const [roleId, setRoleId] = useState<string | null>(null)
  const [reportsTo, setReportsTo] = useState<string>(NONE)
  const [jobId, setJobId] = useState<string>(NONE)
  const [error, setError] = useState<string | undefined>()
  const [isSaving, setIsSaving] = useState(false)

  const close = () => {
    setRoleId(null)
    setReportsTo(NONE)
    setJobId(NONE)
    setError(undefined)
    onClose()
  }

  const save = async () => {
    if (!roleId) {
      setError('Choose the role that is vacant.')
      return
    }
    setIsSaving(true)
    try {
      await createVacancy(organizationId, {
        jobRoleId: roleId,
        reportsToStaffId: reportsTo === NONE ? null : reportsTo,
        jobId: jobId === NONE ? null : jobId,
      })
      notify('success', 'Role marked as vacant')
      setRoleId(null)
      setReportsTo(NONE)
      setJobId(NONE)
      onSaved()
    } catch (err) {
      notify(
        'error',
        getErrorMessage(err, 'We could not mark the role as vacant.'),
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <ConfirmDialog
      open={open}
      title="Mark a role as vacant"
      description="The role keeps its place in the chart until someone is hired."
      confirmLabel="Mark as vacant"
      isConfirming={isSaving}
      onCancel={close}
      onConfirm={() => void save()}>
      <Select
        label="Role"
        name="vacant-role"
        placeholder="Choose a role"
        searchable
        options={roles.map((role) => ({
          value: role.id,
          label: role.title,
          description: [role.departmentName, role.levelName]
            .filter(Boolean)
            .join(', '),
        }))}
        value={roleId}
        error={error}
        onChange={(value) => {
          setRoleId(value)
          setError(undefined)
        }}
      />
      <Select
        label="Reports to"
        name="vacant-reports-to"
        searchable
        options={[
          { value: NONE, label: 'None, top of chart' },
          ...people
            .filter((person) => person.status !== 'ended')
            .map((person) => ({
              value: person.id,
              label: person.fullName,
              description: person.jobTitle,
            })),
        ]}
        value={reportsTo}
        onChange={setReportsTo}
      />
      <Select
        label="Link to a job post"
        name="vacant-job"
        options={[
          { value: NONE, label: 'No job post' },
          ...jobs.map((job) => ({
            value: job.id,
            label: `${job.title}, ${plural(job.applicants, 'applicant')}`,
          })),
        ]}
        value={jobId}
        onChange={setJobId}
      />
      <Alert variant="info">
        When the hire joins, they take this role and its place in the chart, so
        nobody has to enter the reporting line again.
      </Alert>
    </ConfirmDialog>
  )
}
