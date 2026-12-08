import React, { useEffect, useMemo, useState } from 'react'
import { useSWRConfig } from 'swr'

import { Alert } from '@/components/feedback/Alert'
import { Select } from '@/components/forms/Select'
import { TextArea } from '@/components/forms/TextArea'
import { TextInput } from '@/components/forms/TextInput'
import { Button } from '@/components/ui'
import { Switch } from '@/components/ui/Switch'
import { useDepartmentList } from '@/features/organizations/hooks/useCompanyDetails'
import {
  staffMemberKey,
  useStaffOptions,
} from '@/features/people/hooks/useStaffData'
import { useRoles } from '@/features/people/hooks/useStructure'
import {
  linesKey,
  saveRoleAndLines,
} from '@/features/people/services/structureService'
import { StaffMember } from '@/features/people/types'
import { todayDateOnly } from '@/features/people/utils/formatDate'
import { getErrorCode, getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './RoleLines.module.scss'

const NONE = '__none__'
const MAX_REASON = 500

interface Values {
  roleId: string
  department: string
  primaryId: string
  dottedOn: boolean
  dottedId: string
  startsOn: string
  reason: string
}

const valuesOf = (staff: StaffMember): Values => ({
  roleId: staff.role?.id ?? NONE,
  department: staff.department ?? NONE,
  primaryId: staff.managerId ?? NONE,
  dottedOn: !!staff.dottedManager,
  dottedId: staff.dottedManager?.id ?? NONE,
  startsOn: todayDateOnly(),
  reason: '',
})

const sameAsSaved = (values: Values, staff: StaffMember) => {
  const saved = valuesOf(staff)
  const dotted = values.dottedOn ? values.dottedId : NONE
  return (
    values.roleId === saved.roleId &&
    values.department === saved.department &&
    values.primaryId === saved.primaryId &&
    dotted === saved.dottedId
  )
}

/**
 * PMS-04 and PMS-26: the role, department, both managers and the date they apply from, saved
 * together. A loop is refused outright; a manager at or below the person's rank needs a reason.
 */
export const RoleLinesForm: React.FC<{
  organizationId: string
  staff: StaffMember
  variant: 'page' | 'card'
  readOnly?: boolean
  onViewHistory?: () => void
  onCancel?: () => void
}> = ({
  organizationId,
  staff,
  variant,
  readOnly = false,
  onViewHistory,
  onCancel,
}) => {
  const { mutate } = useSWRConfig()
  const { roles } = useRoles(organizationId)
  const { departments } = useDepartmentList(organizationId)
  const { options: people } = useStaffOptions(organizationId, {
    enabled: !readOnly,
  })
  const [values, setValues] = useState<Values>(() => valuesOf(staff))
  const [blocked, setBlocked] = useState<string | null>(null)
  const [rankWarning, setRankWarning] = useState<string | null>(null)
  const [overrideReason, setOverrideReason] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    setValues(valuesOf(staff))
  }, [staff])

  const role = roles.find((item) => item.id === values.roleId) ?? null
  const roleSetsDepartment = !!role?.departmentName
  const department = roleSetsDepartment
    ? role!.departmentName!
    : values.department

  const set = (change: Partial<Values>) => {
    setBlocked(null)
    setRankWarning(null)
    setValues((current) => ({ ...current, ...change }))
  }

  const managerOptions = useMemo(
    () =>
      people
        .filter((person) => person.id !== staff.id && person.status !== 'ended')
        .map((person) => ({
          value: person.id,
          label: person.fullName,
          description: person.jobTitle,
        })),
    [people, staff.id],
  )
  const withCurrent = (id: string | null, name: string | null) =>
    id && !managerOptions.some((option) => option.value === id)
      ? [{ value: id, label: name ?? 'Former manager' }]
      : []

  const roleOptions = [
    { value: NONE, label: 'No role' },
    ...roles.map((item) => ({
      value: item.id,
      label: item.title,
      description: item.departmentName ?? undefined,
    })),
  ]
  const departmentOptions = [
    { value: NONE, label: 'No department' },
    ...departments.map((item) => ({ value: item.name, label: item.name })),
  ]

  const save = async (override?: string) => {
    setIsSaving(true)
    try {
      await saveRoleAndLines(organizationId, staff.id, {
        jobRoleId: values.roleId === NONE ? null : values.roleId,
        ...(roleSetsDepartment
          ? {}
          : {
              department: values.department === NONE ? null : values.department,
            }),
        primaryManagerId: values.primaryId === NONE ? null : values.primaryId,
        dottedManagerId:
          values.dottedOn && values.dottedId !== NONE ? values.dottedId : null,
        startsOn: values.startsOn,
        reason: values.reason.trim() || null,
        overrideReason: override?.trim() || null,
      })
      notify('success', 'Role and reporting line saved')
      setRankWarning(null)
      setOverrideReason('')
      await Promise.all([
        mutate(staffMemberKey(organizationId, staff.id)),
        mutate(linesKey(organizationId, staff.id)),
      ])
    } catch (err) {
      const message = getErrorMessage(err, 'We could not save the change.')
      if (getErrorCode(err) === 'RANK_WARNING') setRankWarning(message)
      else if (/loop/i.test(message)) setBlocked(message)
      else notify('error', message)
    } finally {
      setIsSaving(false)
    }
  }

  const unchanged = sameAsSaved(values, staff)
  const level = role?.levelName ?? staff.role?.levelName ?? ''

  return (
    <div className={styles.form}>
      {blocked && <Alert variant="error">{blocked}</Alert>}
      {rankWarning && <Alert variant="warning">{rankWarning}</Alert>}
      <div className={variant === 'card' ? styles.gridThree : styles.gridTwo}>
        <Select
          label="Role"
          name="role"
          searchable
          options={roleOptions}
          value={values.roleId}
          disabled={readOnly}
          onChange={(value) => set({ roleId: value })}
        />
        {variant === 'page' && (
          <TextInput
            title="Level"
            label="Level"
            name="level"
            value={level}
            disabled
            hint="Inherited from the role."
          />
        )}
        <Select
          label="Department"
          name="department"
          options={
            roleSetsDepartment
              ? [{ value: department, label: department }]
              : departmentOptions
          }
          value={roleSetsDepartment ? department : values.department}
          disabled={readOnly || roleSetsDepartment}
          onChange={(value) => set({ department: value })}
        />
        {variant === 'card' && (
          <TextInput
            title="Level"
            label="Level"
            name="level"
            value={level}
            disabled
            hint="Inherited from the role."
          />
        )}
        <div className={styles.field}>
          <Select
            label={
              variant === 'card'
                ? 'Primary manager, approves goals'
                : 'Primary manager'
            }
            name="primary-manager"
            searchable
            options={[
              { value: NONE, label: 'No manager' },
              ...withCurrent(staff.managerId, staff.managerName),
              ...managerOptions,
            ]}
            value={values.primaryId}
            disabled={readOnly}
            onChange={(value) => set({ primaryId: value })}
          />
          {variant === 'page' && (
            <p className={styles.hint}>
              Approves goals and reads weekly reports.
            </p>
          )}
        </div>
        {variant === 'page' ? (
          <div className={`${styles.dottedPanel} ${styles.wide}`}>
            <Switch
              label="Dotted-line manager (optional)"
              checked={values.dottedOn}
              disabled={readOnly}
              onChange={(checked) => set({ dottedOn: checked })}
            />
            {values.dottedOn && (
              <Select
                label="Dotted-line manager"
                name="dotted-manager"
                searchable
                placeholder="Choose a person"
                options={managerOptions.filter(
                  (option) => option.value !== values.primaryId,
                )}
                value={values.dottedId === NONE ? null : values.dottedId}
                disabled={readOnly}
                onChange={(value) => set({ dottedId: value })}
              />
            )}
            <p className={styles.hint}>
              Sees goals and receives reports. Never approves, so there is
              always one clear approver.
            </p>
          </div>
        ) : (
          <Select
            label="Dotted-line manager, reads reports only"
            name="dotted-manager"
            searchable
            placeholder="None"
            options={[
              { value: NONE, label: 'None' },
              ...managerOptions.filter(
                (option) => option.value !== values.primaryId,
              ),
            ]}
            value={values.dottedOn ? values.dottedId : NONE}
            disabled={readOnly}
            onChange={(value) =>
              set({ dottedOn: value !== NONE, dottedId: value })
            }
          />
        )}
        <TextInput
          title={variant === 'card' ? 'Takes effect from' : 'Effective from'}
          label={variant === 'card' ? 'Takes effect from' : 'Effective from'}
          name="starts-on"
          type="date"
          value={values.startsOn}
          disabled={readOnly}
          hint={
            variant === 'page'
              ? 'Approvals and reports move to the new manager from this date.'
              : undefined
          }
          onChange={(event) => set({ startsOn: event.target.value })}
        />
        {variant === 'page' && (
          <TextInput
            title="Reason for the change"
            label="Reason for the change"
            name="reason"
            value={values.reason}
            maxLength={MAX_REASON}
            disabled={readOnly}
            hint="Saved in the history."
            onChange={(event) => set({ reason: event.target.value })}
          />
        )}
      </div>
      {rankWarning && (
        <div className={styles.overrideCard}>
          <TextArea
            title="Reason for the override"
            name="override-reason"
            rows={3}
            maxLength={MAX_REASON}
            value={overrideReason}
            footer={
              <span className={styles.hint}>
                This reason is saved in the change history
              </span>
            }
            onChange={(event) => setOverrideReason(event.target.value)}
          />
          <div className={styles.actions}>
            <Button
              variant="outline"
              disabled={isSaving}
              onClick={() => {
                setRankWarning(null)
                setOverrideReason('')
              }}>
              Cancel
            </Button>
            <Button
              variant="brand"
              loading={isSaving}
              disabled={!overrideReason.trim()}
              onClick={() => void save(overrideReason)}>
              Save with reason
            </Button>
          </div>
        </div>
      )}
      {!readOnly && !rankWarning && (
        <div className={styles.footer}>
          {variant === 'card' && (
            <p className={styles.hint}>
              Every change is saved with its date and author in the change
              history.
            </p>
          )}
          <div className={styles.actions}>
            {variant === 'card' ? (
              <Button variant="outline" onClick={onViewHistory}>
                View change history
              </Button>
            ) : (
              <Button variant="outline" disabled={isSaving} onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button
              variant="brand"
              loading={isSaving}
              disabled={unchanged}
              onClick={() => void save()}>
              {variant === 'card' ? 'Save changes' : 'Save change'}
            </Button>
          </div>
        </div>
      )}
      {readOnly && variant === 'card' && onViewHistory && (
        <div className={styles.actions}>
          <Button variant="outline" onClick={onViewHistory}>
            View change history
          </Button>
        </div>
      )}
    </div>
  )
}
