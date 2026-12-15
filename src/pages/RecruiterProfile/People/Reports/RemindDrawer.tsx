import React, { useEffect, useState } from 'react'

import { Select } from '@/components/forms/Select'
import { TextArea } from '@/components/forms/TextArea/TextArea'
import { Button } from '@/components/ui'
import { Drawer } from '@/components/ui/Drawer/Drawer'
import { SegmentedControl } from '@/components/ui/SegmentedControl/SegmentedControl'
import { Switch } from '@/components/ui/Switch'
import { useWhatsapp } from '@/features/people/hooks/useReports'
import { RemindInput } from '@/features/people/reportTypes'
import {
  countRemindable,
  remindPeople,
} from '@/features/people/services/reportService'
import { dueFromIso, weekRange } from '@/features/people/utils/reportLabels'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './Reports.module.scss'

type Scope = 'everyone' | 'department' | 'team'
type Who = 'both' | 'not_started' | 'saved'

const SCOPES = [
  { value: 'everyone', label: 'Not sent' },
  { value: 'department', label: 'A department' },
  { value: 'team', label: 'A team' },
]

const WHO_OPTIONS = [
  { value: 'both', label: 'Not started and saved, not sent' },
  { value: 'not_started', label: 'Not started' },
  { value: 'saved', label: 'Saved, not sent' },
]

const STATUSES: Record<Who, RemindInput['statuses']> = {
  both: ['not_started', 'saved'],
  not_started: ['not_started'],
  saved: ['saved'],
}

const MAX_MESSAGE = 500

interface Option {
  label: string
  value: string
}

/** PMS-43: remind everyone who has not sent, or only a department or one manager's team. */
export const RemindDrawer: React.FC<{
  open: boolean
  onClose: () => void
  organizationId: string
  weekStart: string
  weekEnd: string
  dueAt: string
  departments: Option[]
  managers: Option[]
}> = ({
  open,
  onClose,
  organizationId,
  weekStart,
  weekEnd,
  dueAt,
  departments,
  managers,
}) => {
  const { whatsapp } = useWhatsapp(open ? organizationId : null)
  const [scope, setScope] = useState<Scope>('everyone')
  const [departmentId, setDepartmentId] = useState('')
  const [managerStaffId, setManagerStaffId] = useState('')
  const [who, setWho] = useState<Who>('both')
  const [useWhatsappChannel, setUseWhatsappChannel] = useState(true)
  const [message, setMessage] = useState(
    `Your weekly report was due on ${dueFromIso(
      dueAt,
    )}. Please send it today from My work.`,
  )
  const [count, setCount] = useState<{
    count: number
    saved: number
    notStarted: number
  } | null>(null)
  const [isSending, setSending] = useState(false)

  const ready =
    scope === 'everyone' ||
    (scope === 'department' && !!departmentId) ||
    (scope === 'team' && !!managerStaffId)

  const input: RemindInput = {
    week: weekStart,
    departmentId: scope === 'department' ? departmentId : null,
    managerStaffId: scope === 'team' ? managerStaffId : null,
    statuses: STATUSES[who],
  }
  const inputKey = JSON.stringify(input)

  useEffect(() => {
    if (!open || !ready) {
      setCount(null)
      return
    }
    let cancelled = false
    countRemindable(organizationId, JSON.parse(inputKey) as RemindInput)
      .then((result) => {
        if (!cancelled) setCount(result)
      })
      .catch(() => {
        if (!cancelled) setCount(null)
      })
    return () => {
      cancelled = true
    }
  }, [open, ready, organizationId, inputKey])

  const whatsappReady = !!whatsapp?.connected
  const send = async () => {
    setSending(true)
    try {
      const result = await remindPeople(organizationId, {
        ...input,
        whatsapp: whatsappReady && useWhatsappChannel,
        message: message.trim(),
      })
      notify(
        'success',
        `Reminder queued for ${result.queued.toLocaleString()} ${
          result.queued === 1 ? 'person' : 'people'
        }.`,
      )
      onClose()
    } catch (error) {
      notify('error', getErrorMessage(error, 'We could not send the reminder.'))
    } finally {
      setSending(false)
    }
  }

  const people = count?.count ?? 0
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Remind people"
      subtitle={weekRange(weekStart, weekEnd)}
      footer={
        <div className={styles.drawerFooter}>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={isSending}
            disabled={!ready || people === 0 || !message.trim()}
            onClick={() => void send()}>
            Send to {people.toLocaleString()}{' '}
            {people === 1 ? 'person' : 'people'}
          </Button>
        </div>
      }>
      <div className={styles.stack}>
        <SegmentedControl
          label="Who should get it"
          options={SCOPES}
          value={[scope]}
          onChange={([value]) => value && setScope(value as Scope)}
        />
        {scope === 'department' && (
          <Select
            label="Department"
            options={departments}
            value={departmentId}
            onChange={setDepartmentId}
            placeholder="Choose a department"
          />
        )}
        {scope === 'team' && (
          <Select
            label="Manager"
            options={managers}
            value={managerStaffId}
            onChange={setManagerStaffId}
            placeholder="Choose a manager"
            searchable
          />
        )}
        <SegmentedControl
          label="Reports with this status"
          options={WHO_OPTIONS}
          value={[who]}
          onChange={([value]) => value && setWho(value as Who)}
        />
        {count && (
          <div>
            <p className={styles.strong}>
              {count.count.toLocaleString()}{' '}
              {count.count === 1 ? 'person' : 'people'} will get this reminder.
            </p>
            <p className={styles.muted}>
              {count.notStarted.toLocaleString()} have not started and{' '}
              {count.saved.toLocaleString()} saved a report but did not send it.
            </p>
          </div>
        )}
        <div className={styles.stack}>
          <span className={styles.strong}>Send by</span>
          <Switch
            label="Email, always on so everyone gets it"
            checked
            disabled
            onChange={() => undefined}
          />
          <Switch
            label={
              whatsappReady
                ? 'WhatsApp, to people who agreed'
                : 'WhatsApp, not connected'
            }
            checked={whatsappReady && useWhatsappChannel}
            disabled={!whatsappReady}
            onChange={setUseWhatsappChannel}
          />
        </div>
        <TextArea
          title="Message"
          name="remindMessage"
          rows={4}
          maxLength={MAX_MESSAGE}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
        />
        <p className={styles.muted}>
          Large sends are queued. You can leave this page while they go out.
        </p>
      </div>
    </Drawer>
  )
}
