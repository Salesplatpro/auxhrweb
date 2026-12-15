import React, { useState } from 'react'
import { LuUserX } from 'react-icons/lu'
import { Link } from 'react-router-dom'

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { Select } from '@/components/forms/Select'
import { useRecordCheck } from '@/features/people/hooks/useOnboarding'
import { useStaffActions } from '@/features/people/hooks/useStaffActions'
import { peoplePaths } from '@/features/people/paths'
import { END_REASONS, EndReason, StaffMember } from '@/features/people/types'
import { toDateOnly, todayDateOnly } from '@/features/people/utils/formatDate'
import { nameParts } from '@/features/people/utils/nameParts'
import { ONBOARDING_END_REASONS } from '@/features/people/utils/onboardingLabels'

import styles from './EndEmploymentDialog.module.scss'

/** Longest a first-90-days plan can run with extensions; older hires skip the record check. */
const ONBOARDING_LOOKBACK_DAYS = 180

const mightBeOnboarding = (startDate: string) => {
  const since = new Date()
  since.setDate(since.getDate() - ONBOARDING_LOOKBACK_DAYS)
  return startDate >= toDateOnly(since)
}

const oneYearFromToday = () => {
  const date = new Date()
  date.setFullYear(date.getFullYear() + 1)
  return toDateOnly(date)
}

interface EndFormProps {
  staff: StaffMember
  /** E6: inside the first 90 days a reason is required and the record is one click away. */
  reasonRequired: boolean
  isEnding: boolean
  onConfirm: (endDate: string, reason: EndReason | null) => void
  onCancel: () => void
}

const EndForm: React.FC<EndFormProps> = ({
  staff,
  reasonRequired,
  isEnding,
  onConfirm,
  onCancel,
}) => {
  const today = todayDateOnly()
  const latest = oneYearFromToday()
  const [endDate, setEndDate] = useState(staff.endingOn ?? today)
  const [reason, setReason] = useState<EndReason | ''>(staff.endReason ?? '')
  const [touched, setTouched] = useState(false)
  const invalid = !endDate || endDate < staff.startDate || endDate > latest
  const name = nameParts(staff.fullName).firstName || staff.fullName
  const needsRecord = reasonRequired && reason === 'outcomes_not_met'

  const confirm = () => {
    setTouched(true)
    if (invalid) return
    onConfirm(endDate, reason || null)
  }

  return (
    <ConfirmDialog
      open
      variant="danger"
      icon={
        <span className={styles.icon} aria-hidden>
          <LuUserX />
        </span>
      }
      title={`End ${staff.fullName}'s employment?`}
      description={
        reasonRequired
          ? `${name} is inside the first 90 days. Review the record first.`
          : `${name}'s status changes to Ended on the date below. You can still see their records.`
      }
      confirmLabel="End employment"
      confirmDisabled={reasonRequired && (!reason || needsRecord)}
      isConfirming={isEnding}
      onConfirm={confirm}
      onCancel={onCancel}>
      <label className={styles.field}>
        <span className={styles.label}>Last working day</span>
        <input
          type="date"
          className={styles.input}
          value={endDate}
          min={staff.startDate}
          max={latest}
          onChange={(event) => setEndDate(event.target.value)}
        />
        {touched && invalid ? (
          <span className={styles.error} role="alert">
            Pick a date between their start date and a year from today.
          </span>
        ) : (
          endDate > today && (
            <span className={styles.hint}>
              {name} keeps access to My work until this date.
            </span>
          )
        )}
      </label>
      <Select
        name="endReason"
        label={
          reasonRequired
            ? 'Reason (required)'
            : 'Reason (optional, only HR sees it)'
        }
        placeholder="Choose a reason"
        options={reasonRequired ? ONBOARDING_END_REASONS : END_REASONS}
        value={reason}
        onChange={(value) => setReason(value as EndReason)}
      />
      {reasonRequired && (
        <span className={styles.hint}>
          {needsRecord
            ? 'Choose which outcomes were not met on the record page. '
            : ''}
          <Link to={peoplePaths.endEmployment(staff.id)}>Review record</Link>
        </span>
      )}
    </ConfirmDialog>
  )
}

interface EndEmploymentDialogProps {
  staff: StaffMember | null
  organizationId: string | null
  onClose: () => void
}

export const EndEmploymentDialog: React.FC<EndEmploymentDialogProps> = ({
  staff,
  organizationId,
  onClose,
}) => {
  const { endEmployment, isSaving } = useStaffActions(organizationId)
  const checkRecord = !!staff && mightBeOnboarding(staff.startDate)
  const { record, isLoading } = useRecordCheck(
    checkRecord ? organizationId : null,
    staff?.id ?? null,
  )

  if (!staff || (checkRecord && isLoading)) return null

  const handleConfirm = async (endDate: string, reason: EndReason | null) => {
    if (await endEmployment(staff.id, endDate, reason)) onClose()
  }

  return (
    <EndForm
      key={staff.id}
      staff={staff}
      reasonRequired={!!record?.reasonRequired}
      isEnding={isSaving}
      onConfirm={(endDate, reason) => void handleConfirm(endDate, reason)}
      onCancel={onClose}
    />
  )
}
