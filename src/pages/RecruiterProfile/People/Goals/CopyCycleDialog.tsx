import React, { useEffect, useState } from 'react'

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { TextInput } from '@/components/forms/TextInput'
import { GoalCycle } from '@/features/people/goalTypes'
import { copyGoalCycle } from '@/features/people/services/goalService'
import { FRAMEWORKS } from '@/features/people/utils/goalFrameworks'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './Goals.module.scss'

const appliesTo = (cycle: GoalCycle) =>
  cycle.wholeCompany
    ? 'Everyone, across the whole company'
    : cycle.departments.map((department) => department.name).join(', ')

/** PMS-29: a finished cycle is copied with its template and coverage. Only the dates change. */
export const CopyCycleDialog: React.FC<{
  organizationId: string
  cycle: GoalCycle | null
  onClose: () => void
  onCopied: (cycle: GoalCycle) => void
}> = ({ organizationId, cycle, onClose, onCopied }) => {
  const [name, setName] = useState('')
  const [startsOn, setStartsOn] = useState('')
  const [endsOn, setEndsOn] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    setName('')
    setStartsOn('')
    setEndsOn('')
  }, [cycle?.id])

  const ready = name.trim() && startsOn && endsOn && startsOn <= endsOn

  const copy = async () => {
    if (!cycle || !ready) return
    setIsSaving(true)
    try {
      const copied = await copyGoalCycle(organizationId, cycle.id, {
        name: name.trim(),
        startsOn,
        endsOn,
      })
      notify('success', `${copied.name} was created as a draft.`)
      onCopied(copied)
    } catch (err) {
      notify('error', getErrorMessage(err, 'We could not copy the cycle.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <ConfirmDialog
      open={!!cycle}
      title={cycle ? `Copy ${cycle.name} into a new cycle` : ''}
      description="Only the dates need to change. Everything else is kept, and you can still edit the new cycle before it starts."
      confirmLabel="Create cycle"
      variant="ink"
      isConfirming={isSaving}
      confirmDisabled={!ready}
      onCancel={onClose}
      onConfirm={() => void copy()}>
      <TextInput
        title="Cycle name"
        label="Cycle name"
        name="copy-name"
        value={name}
        maxLength={80}
        placeholder="For example, Q1 2027"
        onChange={(event) => setName(event.target.value)}
      />
      <div className={styles.twoColumns}>
        <TextInput
          title="Starts on"
          label="Starts on"
          name="copy-starts"
          type="date"
          value={startsOn}
          onChange={(event) => setStartsOn(event.target.value)}
        />
        <TextInput
          title="Ends on"
          label="Ends on"
          name="copy-ends"
          type="date"
          value={endsOn}
          error={
            startsOn && endsOn && endsOn < startsOn
              ? 'The cycle must end after it starts.'
              : undefined
          }
          onChange={(event) => setEndsOn(event.target.value)}
        />
      </div>
      {cycle && (
        <div className={styles.kept}>
          <span className={styles.label}>What is kept</span>
          <ul className={styles.keptList}>
            <li>Template: {FRAMEWORKS[cycle.framework].short}</li>
            <li>Who it applies to: {appliesTo(cycle)}</li>
            {cycle.overrides.map((override) => (
              <li key={override.departmentId}>
                {override.departmentName} uses{' '}
                {FRAMEWORKS[override.framework].short}
              </li>
            ))}
            <li>Goal scope for each level, from the level ladder</li>
          </ul>
        </div>
      )}
    </ConfirmDialog>
  )
}
