import React, { useState } from 'react'

import { Alert } from '@/components/feedback/Alert'
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { Select } from '@/components/forms/Select'
import { TextInput } from '@/components/forms/TextInput'
import { ToolField } from '@/features/people/goalTypes'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

/** Connects an outside system with the company's own keys. Saved keys are never shown again. */
export const ConnectFieldsDialog: React.FC<{
  label: string
  fields: ToolField[]
  settings: Record<string, string>
  connected: boolean
  onSubmit: (values: Record<string, string>) => Promise<void>
  onClose: () => void
}> = ({ label, fields, settings, connected, onSubmit, onClose }) => {
  const [values, setValues] = useState<Record<string, string>>(settings)
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  const save = async () => {
    setSaving(true)
    setProblem(null)
    try {
      await onSubmit(values)
      notify('success', `${label} connected.`)
      onClose()
    } catch (error) {
      setProblem(getErrorMessage(error, `Could not connect ${label}.`))
    } finally {
      setSaving(false)
    }
  }

  return (
    <ConfirmDialog
      open
      title={connected ? `Manage ${label}` : `Connect ${label}`}
      description={
        connected
          ? 'Saved keys are never shown. Leave a key blank to keep it.'
          : 'Paste the details from your account. Keys are stored encrypted and never shown again.'
      }
      confirmLabel={connected ? 'Save' : 'Connect'}
      isConfirming={saving}
      onConfirm={() => void save()}
      onCancel={onClose}>
      {problem && <Alert variant="error">{problem}</Alert>}
      {fields.map((field) =>
        field.options ? (
          <Select
            key={field.key}
            label={field.label}
            name={field.key}
            options={field.options.map((option) => ({
              value: option,
              label: option,
            }))}
            value={values[field.key] ?? null}
            onChange={(value) => setValues({ ...values, [field.key]: value })}
          />
        ) : (
          <TextInput
            key={field.key}
            title={field.label}
            label={field.label}
            name={field.key}
            type={field.secret ? 'password' : 'text'}
            placeholder={
              field.secret && connected
                ? 'Saved, leave blank to keep'
                : field.hint
            }
            value={values[field.key] ?? ''}
            onChange={(event) =>
              setValues({ ...values, [field.key]: event.target.value })
            }
          />
        ),
      )}
    </ConfirmDialog>
  )
}
