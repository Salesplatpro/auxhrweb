import React, { useEffect, useState } from 'react'
import useSWR from 'swr'

import { TextInput } from '@/components/forms/TextInput'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button, EmptyState } from '@/components/ui'
import { Spinner } from '@/components/ui/Spinner'
import { Switch } from '@/components/ui/Switch'
import { useWhatsappConsent } from '@/features/people/hooks/useReports'
import { saveWhatsappConsent } from '@/features/people/services/reportService'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './NotificationSettings.module.scss'
import {
  fetchNotificationSettings,
  NOTIFICATION_SETTINGS_KEY,
  NotificationSettings as Settings,
  saveNotificationSettings,
  TopicChannels,
} from './notificationSettingsService'

const CHANNELS: Array<{ key: keyof TopicChannels; label: string }> = [
  { key: 'email', label: 'Email' },
  { key: 'whatsapp', label: 'WhatsApp' },
  { key: 'inApp', label: 'In the app' },
]

const MIN_PHONE_DIGITS = 8

const WhatsappNumber: React.FC<{ staffId: string }> = ({ staffId }) => {
  const { consent, mutate } = useWhatsappConsent(staffId)
  const [phone, setPhone] = useState('')
  const [saving, setSaving] = useState(false)
  useEffect(
    () => setPhone(consent?.phone ? `+${consent.phone}` : ''),
    [consent?.phone],
  )
  if (!consent) return null
  if (!consent.available) {
    return (
      <p className={styles.muted}>
        Your company has not set up WhatsApp, so reminders come by email.
      </p>
    )
  }

  const save = async (agreed: boolean) => {
    setSaving(true)
    try {
      await mutate(
        await saveWhatsappConsent(staffId, {
          agreed,
          phone: agreed ? phone : null,
        }),
        { revalidate: false },
      )
      notify(
        'success',
        agreed ? 'WhatsApp number saved.' : 'WhatsApp reminders turned off.',
      )
    } catch (error) {
      notify(
        'error',
        getErrorMessage(error, 'Could not save your WhatsApp number.'),
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={styles.phone}>
      <TextInput
        title="WhatsApp number"
        label="WhatsApp number"
        name="whatsappPhone"
        type="tel"
        placeholder="+234 800 000 0000"
        hint="Reminders go to this number."
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
      />
      <div className={styles.actions}>
        <Button
          loading={saving}
          disabled={phone.replace(/\D/g, '').length < MIN_PHONE_DIGITS}
          onClick={() => void save(true)}>
          Save number
        </Button>
        {consent.agreed && (
          <Button
            variant="outline"
            disabled={saving}
            onClick={() => void save(false)}>
            Stop WhatsApp reminders
          </Button>
        )}
      </div>
    </div>
  )
}

/** GAP-11: how AuxHR reaches this person, per message, with quiet hours and the WhatsApp number. */
export const NotificationSettings: React.FC<{ staffId: string }> = ({
  staffId,
}) => {
  const { data, error, mutate } = useSWR(
    NOTIFICATION_SETTINGS_KEY,
    fetchNotificationSettings,
  )
  const [draft, setDraft] = useState<Settings | null>(null)
  const [saving, setSaving] = useState(false)
  useEffect(() => setDraft(data ?? null), [data])

  if (error) {
    return (
      <EmptyState
        title="Couldn't load your notification settings"
        description="Something went wrong on our side. Refresh the page to try again."
      />
    )
  }
  if (!draft) return <Spinner />

  const setChannel = (
    index: number,
    key: keyof TopicChannels,
    value: boolean,
  ) =>
    setDraft({
      ...draft,
      topics: draft.topics.map((row, i) =>
        i === index ? { ...row, [key]: value } : row,
      ),
    })
  const setQuiet = (changes: Partial<Settings['quiet']>) =>
    setDraft({ ...draft, quiet: { ...draft.quiet, ...changes } })

  const save = async () => {
    setSaving(true)
    try {
      const saved = await saveNotificationSettings({
        topics: draft.topics.map(({ topic, email, whatsapp, inApp }) => ({
          topic,
          email,
          whatsapp,
          inApp,
        })),
        quiet: draft.quiet,
      })
      await mutate(saved, { revalidate: false })
      notify('success', 'Notification settings saved.')
    } catch (saveError) {
      notify(
        'error',
        getErrorMessage(saveError, 'Could not save your settings.'),
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={styles.stack}>
      <PagePanel
        title="Notification settings"
        hint="Choose how AuxHR reaches you.">
        <div
          className={styles.table}
          role="table"
          aria-label="Notification settings">
          <div className={styles.head} role="row">
            <span role="columnheader">Message</span>
            {CHANNELS.map((channel) => (
              <span
                key={channel.key}
                role="columnheader"
                className={styles.channel}>
                {channel.label}
              </span>
            ))}
          </div>
          {draft.topics.map((row, index) => (
            <div key={row.topic} className={styles.row} role="row">
              <span role="cell" className={styles.message}>
                {row.label}
              </span>
              {CHANNELS.map((channel) => (
                <span key={channel.key} role="cell" className={styles.channel}>
                  <Switch
                    label={`${row.label}, ${channel.label}`}
                    hideLabel
                    checked={row[channel.key]}
                    onChange={(value) => setChannel(index, channel.key, value)}
                  />
                </span>
              ))}
            </div>
          ))}
        </div>
      </PagePanel>

      <PagePanel
        title="Quiet hours"
        hint="WhatsApp and email wait until the morning. In-app notices still arrive.">
        <Switch
          label="No messages at night"
          checked={draft.quiet.on}
          onChange={(on) => setQuiet({ on })}
        />
        <div className={styles.times}>
          <TextInput
            title="From"
            label="From"
            name="quietStart"
            type="time"
            value={draft.quiet.start}
            disabled={!draft.quiet.on}
            onChange={(event) => setQuiet({ start: event.target.value })}
          />
          <TextInput
            title="Until"
            label="Until"
            name="quietEnd"
            type="time"
            value={draft.quiet.end}
            disabled={!draft.quiet.on}
            onChange={(event) => setQuiet({ end: event.target.value })}
          />
        </div>
        <p className={styles.muted}>Times are Lagos time.</p>
      </PagePanel>

      <div className={styles.actions}>
        <Button loading={saving} onClick={() => void save()}>
          Save changes
        </Button>
      </div>

      <PagePanel
        title="WhatsApp number"
        hint="Reminders go to this number when you agree to WhatsApp.">
        <WhatsappNumber staffId={staffId} />
      </PagePanel>
    </div>
  )
}
