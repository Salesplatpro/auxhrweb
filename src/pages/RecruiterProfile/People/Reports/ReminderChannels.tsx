import React, { useState } from 'react'

import { Alert } from '@/components/feedback/Alert'
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { TextInput } from '@/components/forms/TextInput'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel, StatCard, StatGrid } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Drawer } from '@/components/ui/Drawer/Drawer'
import { Pill, PillTone } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import { Switch } from '@/components/ui/Switch'
import { TextLink } from '@/components/ui/TextLink'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { useWhatsapp } from '@/features/people/hooks/useReports'
import { peoplePaths } from '@/features/people/paths'
import { WhatsappSettings } from '@/features/people/reportTypes'
import {
  connectWhatsapp,
  disconnectWhatsapp,
  sendWhatsappTest,
  updateWhatsapp,
} from '@/features/people/services/reportService'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './Reports.module.scss'

type Template = WhatsappSettings['templates'][number]
type Delivery = WhatsappSettings['deliveries'][number]

const TIER_LIMITS: Record<string, string> = {
  TIER_250: '250 messages a day',
  TIER_1K: '1,000 messages a day',
  TIER_10K: '10,000 messages a day',
  TIER_100K: '100,000 messages a day',
  TIER_UNLIMITED: 'No daily limit',
}

const templateStatus = (
  status: string | null,
): { label: string; tone: PillTone } => {
  if (status === 'APPROVED') return { label: 'Approved', tone: 'success' }
  if (status === 'PENDING' || status === 'IN_APPEAL') {
    return { label: 'In review', tone: 'warning' }
  }
  if (status === 'REJECTED' || status === 'DISABLED' || status === 'PAUSED') {
    return { label: 'Not approved', tone: 'danger' }
  }
  return { label: 'Not created yet', tone: 'neutral' }
}

const TEMPLATE_COLUMNS: ColumnDef<Template>[] = [
  { key: 'name', header: 'Template', render: (row) => row.name },
  { key: 'when', header: 'When it is sent', render: (row) => row.when },
  {
    key: 'language',
    header: 'Language',
    hideBelow: 900,
    render: (row) => row.language,
  },
  {
    key: 'status',
    header: 'Status',
    render: (row) => {
      const status = templateStatus(row.status)
      return (
        <Pill tone={status.tone} size="sm">
          {status.label}
        </Pill>
      )
    },
  },
]

const count = (value: number) => value.toLocaleString()

const DELIVERY_COLUMNS: ColumnDef<Delivery>[] = [
  { key: 'label', header: 'Reminder', render: (row) => row.label },
  { key: 'sent', header: 'Sent to', render: (row) => count(row.sent) },
  {
    key: 'delivered',
    header: 'Delivered',
    render: (row) => count(row.delivered),
  },
  {
    key: 'read',
    header: 'Read',
    hideBelow: 900,
    render: (row) => count(row.read),
  },
  {
    key: 'fellBack',
    header: 'Fell back to email',
    render: (row) => count(row.fellBack),
  },
]

const ConnectForm: React.FC<{
  organizationId: string
  onConnected: (settings: WhatsappSettings) => void
}> = ({ organizationId, onConnected }) => {
  const [form, setForm] = useState({
    phoneNumberId: '',
    businessAccountId: '',
    accessToken: '',
  })
  const [isSaving, setSaving] = useState(false)
  const ready = Object.values(form).every((value) => value.trim())
  const connect = async () => {
    setSaving(true)
    try {
      onConnected(await connectWhatsapp(organizationId, form))
      notify('success', 'WhatsApp is connected.')
    } catch (error) {
      notify(
        'error',
        getErrorMessage(error, 'We could not connect this WhatsApp number.'),
      )
    } finally {
      setSaving(false)
    }
  }
  return (
    <PagePanel
      title="Connect a WhatsApp business number"
      hint="Copy these from your WhatsApp Business account in Meta. Until a number is connected, every reminder goes by email.">
      <div className={styles.stack}>
        <div className={styles.fields}>
          <TextInput
            title="Phone number ID"
            label="Phone number ID"
            name="phoneNumberId"
            value={form.phoneNumberId}
            onChange={(event) =>
              setForm({ ...form, phoneNumberId: event.target.value })
            }
          />
          <TextInput
            title="Business account ID"
            label="Business account ID"
            name="businessAccountId"
            value={form.businessAccountId}
            onChange={(event) =>
              setForm({ ...form, businessAccountId: event.target.value })
            }
          />
        </div>
        <TextInput
          title="Access token"
          label="Access token"
          name="accessToken"
          type="password"
          value={form.accessToken}
          onChange={(event) =>
            setForm({ ...form, accessToken: event.target.value })
          }
        />
        <div>
          <Button
            loading={isSaving}
            disabled={!ready}
            onClick={() => void connect()}>
            Connect number
          </Button>
        </div>
      </div>
    </PagePanel>
  )
}

const TestDrawer: React.FC<{
  open: boolean
  organizationId: string
  onClose: () => void
}> = ({ open, organizationId, onClose }) => {
  const [phone, setPhone] = useState('')
  const [isSending, setSending] = useState(false)
  const send = async () => {
    setSending(true)
    try {
      await sendWhatsappTest(organizationId, phone)
      notify('success', 'Test message sent. Check the phone.')
      onClose()
    } catch (error) {
      notify('error', getErrorMessage(error, 'We could not send the test.'))
    } finally {
      setSending(false)
    }
  }
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Send a test message"
      subtitle="Sends the weekly report reminder template to one phone."
      footer={
        <div className={styles.drawerFooter}>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={isSending}
            disabled={!phone.trim()}
            onClick={() => void send()}>
            Send test
          </Button>
        </div>
      }>
      <TextInput
        title="Phone number"
        label="Phone number"
        name="testPhone"
        placeholder="+234 800 000 0000"
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
      />
    </Drawer>
  )
}

/** PMS-46: how reminders reach people, by email and WhatsApp, and how they were delivered. */
export const ReminderChannels = () => {
  const { organizationId } = usePeopleAccess()
  const { whatsapp, isLoading, hasError, mutate } = useWhatsapp(organizationId)
  const [fallback, setFallback] = useState<boolean | null>(null)
  const [isSaving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [disconnecting, setDisconnecting] = useState(false)
  const [isDisconnecting, setIsDisconnecting] = useState(false)

  const account = whatsapp?.account ?? null
  const fallbackOn = fallback ?? account?.fallbackToEmail ?? true
  const changed =
    !!account && fallback !== null && fallback !== account.fallbackToEmail

  const save = async () => {
    if (!organizationId) return
    setSaving(true)
    try {
      await mutate(await updateWhatsapp(organizationId, fallbackOn), {
        revalidate: false,
      })
      setFallback(null)
      notify('success', 'Changes saved.')
    } catch (error) {
      notify('error', getErrorMessage(error, 'We could not save the changes.'))
    } finally {
      setSaving(false)
    }
  }

  const disconnect = async () => {
    if (!organizationId) return
    setIsDisconnecting(true)
    try {
      await disconnectWhatsapp(organizationId)
      setDisconnecting(false)
      await mutate()
      notify('success', 'WhatsApp is disconnected. Reminders go by email.')
    } catch (error) {
      notify(
        'error',
        getErrorMessage(error, 'We could not disconnect WhatsApp.'),
      )
    } finally {
      setIsDisconnecting(false)
    }
  }

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Report status', to: peoplePaths.weeklyReports },
          { label: 'Reminder channels' },
        ]}
      />
      <PageHero
        compact
        title="Reminder channels"
        lead="Choose how reminders reach people. Email always works. WhatsApp goes to people who agreed to it."
        actions={
          account ? (
            <>
              <Button variant="outline" pill onClick={() => setTesting(true)}>
                Send a test message
              </Button>
              <Button
                variant="ink"
                pill
                loading={isSaving}
                disabled={!changed}
                onClick={() => void save()}>
                Save changes
              </Button>
            </>
          ) : undefined
        }
      />
      {isLoading ? (
        <Spinner />
      ) : hasError || !whatsapp || !organizationId ? (
        <EmptyState
          title="We could not load the reminder channels"
          description="Check your connection and try again."
          action={<Button onClick={() => void mutate()}>Try again</Button>}
        />
      ) : !account ? (
        <ConnectForm
          organizationId={organizationId}
          onConnected={(settings) =>
            void mutate(settings, { revalidate: false })
          }
        />
      ) : (
        <div className={styles.stack}>
          {!whatsapp.reachable && (
            <Alert variant="warning">
              We could not reach WhatsApp just now, so the template status may
              be out of date. Reminders still go by email if WhatsApp fails.
            </Alert>
          )}
          <PagePanel
            title="WhatsApp business number"
            hint={`Messages are sent from this number. Connected by ${
              account.connectedByName
            } on ${formatDateOnly(account.connectedAt)}.`}
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDisconnecting(true)}>
                Disconnect
              </Button>
            }>
            <dl className={styles.fields}>
              <div className={styles.cell}>
                <dt className={styles.muted}>Number</dt>
                <dd className={styles.row}>
                  {account.displayPhone}
                  <Pill tone="success" size="sm">
                    Connected
                  </Pill>
                </dd>
              </div>
              <div className={styles.cell}>
                <dt className={styles.muted}>Display name</dt>
                <dd className={styles.row}>
                  {account.displayName}
                  {account.nameStatus && (
                    <Pill
                      tone={
                        account.nameStatus === 'APPROVED'
                          ? 'success'
                          : 'warning'
                      }
                      size="sm">
                      {account.nameStatus === 'APPROVED'
                        ? 'Approved'
                        : 'In review'}
                    </Pill>
                  )}
                </dd>
              </div>
              <div className={styles.cell}>
                <dt className={styles.muted}>Daily sending limit</dt>
                <dd className={styles.row}>
                  {(account.messagingLimitTier &&
                    TIER_LIMITS[account.messagingLimitTier]) ??
                    'Not known yet'}
                  {account.qualityRating && (
                    <Pill
                      tone={
                        account.qualityRating === 'GREEN'
                          ? 'neutral'
                          : 'warning'
                      }
                      size="sm">
                      {account.qualityRating === 'GREEN'
                        ? 'Standard'
                        : 'Low quality'}
                    </Pill>
                  )}
                </dd>
              </div>
            </dl>
          </PagePanel>
          <PagePanel
            flush
            title="Message templates"
            hint="Only templates approved by WhatsApp can be sent.">
            <DataTable
              ariaLabel="Message templates"
              variant="plain"
              columns={TEMPLATE_COLUMNS}
              data={whatsapp.templates}
              getRowKey={(row) => row.key}
            />
          </PagePanel>
          <PagePanel
            title="Who gets WhatsApp"
            hint="People must agree before they get WhatsApp messages.">
            <StatGrid>
              <StatCard
                label="Agreed to WhatsApp"
                value={`${count(whatsapp.consent.agreed)} of ${count(
                  whatsapp.consent.total,
                )}`}
                caption="Asked when they first open their weekly report"
              />
              <StatCard
                label="Not agreed, email only"
                value={`${count(whatsapp.consent.notAgreed)} ${
                  whatsapp.consent.notAgreed === 1 ? 'person' : 'people'
                }`}
                caption="They can change this in My work"
              />
            </StatGrid>
          </PagePanel>
          <PagePanel
            title="If WhatsApp fails"
            hint="The same reminder goes by email, so nobody misses it.">
            <Switch
              label="Send by email when WhatsApp fails"
              checked={fallbackOn}
              onChange={setFallback}
            />
          </PagePanel>
          <PagePanel
            flush
            title="Delivery status, this week"
            hint="Every reminder and where it reached people.">
            <DataTable
              ariaLabel="Delivery status"
              variant="plain"
              columns={DELIVERY_COLUMNS}
              data={whatsapp.deliveries}
              getRowKey={(row) => row.kind}
              emptyState={
                <EmptyState
                  title="No reminders sent this week"
                  description="Delivery numbers show here after the first reminder goes out."
                />
              }
            />
          </PagePanel>
        </div>
      )}
      <PagePanel
        title="Reminder text"
        hint="Choose what the reminder email says, for the whole company or one department."
        action={
          <TextLink to={peoplePaths.reminderTexts}>Edit reminder text</TextLink>
        }>
        <span className={styles.muted}>
          WhatsApp reminders use the message Meta approved.
        </span>
      </PagePanel>
      {organizationId && (
        <TestDrawer
          open={testing}
          organizationId={organizationId}
          onClose={() => setTesting(false)}
        />
      )}
      <ConfirmDialog
        open={disconnecting}
        title="Disconnect WhatsApp?"
        description="Reminders will go by email only until you connect a number again."
        confirmLabel="Disconnect"
        variant="danger"
        isConfirming={isDisconnecting}
        onConfirm={() => void disconnect()}
        onCancel={() => setDisconnecting(false)}
      />
    </PageShell>
  )
}
