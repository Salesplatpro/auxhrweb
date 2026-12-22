import React, { useState } from 'react'

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { Select } from '@/components/forms/Select'
import { TextArea } from '@/components/forms/TextArea'
import { Spinner } from '@/components/ui/Spinner'
import { CalibrationManager } from '@/features/people/calibrationTypes'
import { useManagerPeople } from '@/features/people/hooks/useCalibration'
import { changeRating } from '@/features/people/services/calibrationService'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './ReviewSetup.module.scss'

const MAX_REASON = 1000

export const ChangeRatingDialog: React.FC<{
  base: string
  manager: CalibrationManager
  levels: Array<{ level: number; name: string }>
  onDone: () => void
  onCancel: () => void
}> = ({ base, manager, levels, onDone, onCancel }) => {
  const { people, isLoading, hasError } = useManagerPeople(
    base,
    manager.managerId,
  )
  const [staffId, setStaffId] = useState('')
  const [rating, setRating] = useState('')
  const [reason, setReason] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const person = people.find((row) => row.staffId === staffId)
  const ready =
    !!person &&
    !!rating &&
    Number(rating) !== person.rating &&
    reason.trim().length > 0

  const save = async () => {
    setIsSaving(true)
    try {
      await changeRating(base, staffId, {
        rating: Number(rating),
        reason: reason.trim(),
      })
      notify(
        'success',
        'Rating changed. The reason is kept in the audit trail.',
      )
      onDone()
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not change this rating.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <ConfirmDialog
      open
      title="Change a rating"
      description={`${manager.name}'s team. The old and new rating and your reason are kept in the audit trail.`}
      confirmLabel="Save change"
      confirmDisabled={!ready}
      isConfirming={isSaving}
      onConfirm={() => void save()}
      onCancel={onCancel}>
      {isLoading ? (
        <Spinner />
      ) : hasError ? (
        <p>Couldn&apos;t load this team. Close this and try again.</p>
      ) : (
        <div className={styles.stack}>
          <Select
            label="Person"
            name="calibrationPerson"
            placeholder="Choose a person"
            value={staffId || null}
            options={people.map((row) => ({
              value: row.staffId,
              label: `${row.fullName}, now ${row.rating} ${row.ratingName}`,
            }))}
            onChange={(value) => {
              setStaffId(value)
              setRating('')
            }}
          />
          <Select
            label="New rating"
            name="calibrationRating"
            placeholder="Choose a rating"
            value={rating || null}
            options={levels.map((level) => ({
              value: String(level.level),
              label: `${level.level}, ${level.name}`,
            }))}
            onChange={setRating}
          />
          <TextArea
            title="Reason"
            name="calibrationReason"
            value={reason}
            maxLength={MAX_REASON}
            placeholder="Why the rating changes"
            onChange={(event) => setReason(event.target.value)}
          />
        </div>
      )}
    </ConfirmDialog>
  )
}
