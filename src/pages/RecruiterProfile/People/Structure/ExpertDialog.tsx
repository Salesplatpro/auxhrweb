import React, { useState } from 'react'

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { CheckBox } from '@/components/forms/CheckBox'
import { acknowledgeExpertBuilder } from '@/features/people/services/structureService'
import { LadderState } from '@/features/people/structureTypes'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './Levels.module.scss'

/** PMS-01b: the builder opens only after the person declares they are an expert. */
export const ExpertDialog: React.FC<{
  open: boolean
  organizationId: string
  onCancel: () => void
  onOpened: (state: LadderState) => void
}> = ({ open, organizationId, onCancel, onOpened }) => {
  const [ticked, setTicked] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const close = () => {
    setTicked(false)
    onCancel()
  }

  const confirm = async () => {
    setIsSaving(true)
    try {
      const state = await acknowledgeExpertBuilder(organizationId)
      setTicked(false)
      onOpened(state)
    } catch (err) {
      notify('error', getErrorMessage(err, 'We could not open the builder.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <ConfirmDialog
      open={open}
      title="Build the levels from scratch"
      description="This builder is for people who design organisation structures for a living. It has no default levels, so you define every rank, reporting rule and visibility setting yourself."
      cancelLabel="Use the default levels instead"
      confirmLabel="Open the builder"
      confirmDisabled={!ticked}
      isConfirming={isSaving}
      onCancel={close}
      onConfirm={() => void confirm()}>
      <div className={styles.expertBox}>
        <CheckBox
          name="expert-acknowledgement"
          label="I confirm that I am an expert in organisational structuring, and I understand that AuxHR does not check this."
          checked={ticked}
          onChange={(event) => setTicked(event.target.checked)}
        />
      </div>
      {!ticked && (
        <p className={styles.muted}>
          The button below stays off until you tick the box.
        </p>
      )}
    </ConfirmDialog>
  )
}
