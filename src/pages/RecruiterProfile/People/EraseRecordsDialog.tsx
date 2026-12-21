import React, { useEffect, useState } from 'react'
import { LuTrash2 } from 'react-icons/lu'

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { useStaffActions } from '@/features/people/hooks/useStaffActions'
import { eraseStaffRecords } from '@/features/people/services/peopleService'
import { StaffMember } from '@/features/people/types'
import { getErrorMessage } from '@/utils/getErrorMessage'

import styles from './EraseRecordsDialog.module.scss'

type Preview =
  | { state: 'loading' }
  | { state: 'ready'; counts: Array<[string, number]> }
  | { state: 'refused'; message: string }

interface EraseRecordsDialogProps {
  staff: StaffMember | null
  organizationId: string
  onClose: () => void
}

export const EraseRecordsDialog: React.FC<EraseRecordsDialogProps> = ({
  staff,
  organizationId,
  onClose,
}) => {
  const { eraseRecords, isSaving } = useStaffActions(organizationId)
  const [preview, setPreview] = useState<Preview>({ state: 'loading' })
  const staffId = staff?.id

  useEffect(() => {
    if (!staffId) return
    let current = true
    setPreview({ state: 'loading' })
    eraseStaffRecords(organizationId, staffId, true).then(
      (result) => {
        if (!current) return
        setPreview({
          state: 'ready',
          counts: Object.entries(result.counts).filter(
            ([, count]) => count > 0,
          ),
        })
      },
      (error: unknown) => {
        if (!current) return
        setPreview({
          state: 'refused',
          message: getErrorMessage(error, 'Could not count these records.'),
        })
      },
    )
    return () => {
      current = false
    }
  }, [organizationId, staffId])

  if (!staff) return null

  const confirm = async () => {
    if (await eraseRecords(staff)) onClose()
  }

  return (
    <ConfirmDialog
      open
      variant="danger"
      icon={
        <span className={styles.icon} aria-hidden>
          <LuTrash2 />
        </span>
      }
      title={`Erase ${staff.fullName}'s records?`}
      description="Their performance and onboarding records are deleted for good. Their employee details and activity log stay."
      confirmLabel="Erase records"
      confirmDisabled={preview.state !== 'ready'}
      isConfirming={isSaving}
      onConfirm={() => void confirm()}
      onCancel={onClose}>
      {preview.state === 'loading' && (
        <p className={styles.note}>Counting records</p>
      )}
      {preview.state === 'refused' && (
        <p className={styles.note} role="alert">
          {preview.message}
        </p>
      )}
      {preview.state === 'ready' &&
        (preview.counts.length > 0 ? (
          <ul className={styles.counts} aria-label="Records to erase">
            {preview.counts.map(([label, count]) => (
              <li key={label}>
                {count} {label}
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.note}>
            There are no performance or onboarding records left to erase.
          </p>
        ))}
    </ConfirmDialog>
  )
}
