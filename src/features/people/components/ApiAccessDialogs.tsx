import React, { useState } from 'react'

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { CheckBox } from '@/components/forms/CheckBox'
import { Select } from '@/components/forms/Select'
import { TextInput } from '@/components/forms/TextInput'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import { ApiAccessView, ApiScope, WebhookEvent } from '../apiAccessTypes'
import { addWebhook, createApiKey } from '../services/apiAccessService'
import styles from './ApiAccessDialogs.module.scss'

export const WEBHOOK_EVENT_OPTIONS: Array<{
  value: WebhookEvent
  label: string
}> = [
  { value: 'goal_approved', label: 'Goal approved' },
  { value: 'review_locked', label: 'Review locked' },
  { value: 'report_late', label: 'Report late' },
]

interface KeyDialogProps {
  organizationId: string
  scopes: ApiAccessView['scopes']
  onCreated: (key: string) => void
  onCancel: () => void
}

export const CreateKeyDialog: React.FC<KeyDialogProps> = ({
  organizationId,
  scopes,
  onCreated,
  onCancel,
}) => {
  const [name, setName] = useState('')
  const [chosen, setChosen] = useState<ApiScope[]>([])
  const [isSaving, setIsSaving] = useState(false)

  const toggle = (scope: ApiScope) =>
    setChosen((current) =>
      current.includes(scope)
        ? current.filter((item) => item !== scope)
        : [...current, scope],
    )

  const save = async () => {
    setIsSaving(true)
    try {
      const created = await createApiKey(organizationId, {
        name,
        scopes: chosen,
      })
      onCreated(created.key)
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not create the key.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <ConfirmDialog
      open
      title="Create a key"
      description="A key can only read what you choose here. It never reads pay, ratings or anything private."
      confirmLabel="Create key"
      confirmDisabled={!name.trim() || chosen.length === 0}
      isConfirming={isSaving}
      onConfirm={() => void save()}
      onCancel={onCancel}>
      <div className={styles.stack}>
        <TextInput
          title="Name"
          name="apiKeyName"
          label="Name"
          value={name}
          placeholder="Payroll link"
          onChange={(event) => setName(event.target.value)}
        />
        {scopes.map((scope) => (
          <CheckBox
            key={scope.key}
            name={`scope-${scope.key}`}
            label={scope.label}
            checked={chosen.includes(scope.key)}
            onChange={() => toggle(scope.key)}
          />
        ))}
      </div>
    </ConfirmDialog>
  )
}

interface WebhookDialogProps {
  organizationId: string
  onCreated: (secret: string) => void
  onCancel: () => void
}

export const AddWebhookDialog: React.FC<WebhookDialogProps> = ({
  organizationId,
  onCreated,
  onCancel,
}) => {
  const [event, setEvent] = useState<WebhookEvent>('goal_approved')
  const [url, setUrl] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const save = async () => {
    setIsSaving(true)
    try {
      const created = await addWebhook(organizationId, { event, url })
      onCreated(created.secret)
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not add the webhook.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <ConfirmDialog
      open
      title="Add a webhook"
      description="We send a signed notice to this address when the event happens. It must be a public https address."
      confirmLabel="Add webhook"
      confirmDisabled={!url.trim()}
      isConfirming={isSaving}
      onConfirm={() => void save()}
      onCancel={onCancel}>
      <div className={styles.stack}>
        <Select
          label="Event"
          name="webhookEvent"
          value={event}
          options={WEBHOOK_EVENT_OPTIONS}
          onChange={(value) => setEvent(value as WebhookEvent)}
        />
        <TextInput
          title="Address"
          name="webhookUrl"
          label="Address"
          value={url}
          placeholder="https://hr.example.com/hooks/goals"
          onChange={(event) => setUrl(event.target.value)}
        />
      </div>
    </ConfirmDialog>
  )
}
