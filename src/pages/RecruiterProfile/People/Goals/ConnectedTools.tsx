import React, { useRef, useState } from 'react'
import { Modal } from 'react-responsive-modal'
import useSWR from 'swr'

import { Alert } from '@/components/feedback/Alert'
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { Select } from '@/components/forms/Select'
import { TextArea } from '@/components/forms/TextArea'
import { TextInput } from '@/components/forms/TextInput'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Pill, PillTone } from '@/components/ui/Pill'
import {
  ConnectedToolRow,
  ConnectedTools as ConnectedToolsData,
} from '@/features/people/goalTypes'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { peoplePaths } from '@/features/people/paths'
import {
  connectedToolsKey,
  connectTool,
  disconnectTool,
  fetchConnectedTools,
} from '@/features/people/services/goalService'
import { sendSupportRequest } from '@/features/support/services/supportService'
import { formatTimeAgo } from '@/utils/calculateDaysFromCreation'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './ConnectedTools.module.scss'

const STATUS: Record<
  ConnectedToolRow['status'],
  { label: string; tone: PillTone }
> = {
  connected: { label: 'Connected', tone: 'success' },
  failing: { label: 'Not answering', tone: 'danger' },
  not_connected: { label: 'Not connected', tone: 'neutral' },
}

const rules = (refreshHours: number) => [
  {
    name: 'The tool is the record',
    detail: "A number from a tool can't be typed over. People can add a note.",
    value: 'On',
  },
  {
    name: 'How often numbers refresh',
    detail: `Every ${refreshHours} hours, and when someone opens a page with an older number.`,
    value: `${refreshHours} hours`,
  },
  {
    name: 'If a tool stops working',
    detail: 'The last number stays, marked as the last one the tool gave.',
    value: 'On',
  },
  {
    name: 'Who can connect a tool',
    detail: 'The company owner and company-wide HR admins.',
    value: 'Owner, HR',
  },
]

const ConnectDialog: React.FC<{
  organizationId: string
  tool: ConnectedToolRow
  onClose: () => void
  onSaved: (data: ConnectedToolsData) => void
}> = ({ organizationId, tool, onClose, onSaved }) => {
  const connected = tool.status !== 'not_connected'
  const [values, setValues] = useState<Record<string, string>>(tool.settings)
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  const save = async () => {
    setSaving(true)
    setProblem(null)
    try {
      onSaved(await connectTool(organizationId, tool.provider, values))
      notify('success', `${tool.label} connected.`)
      onClose()
    } catch (error) {
      setProblem(getErrorMessage(error, `Could not connect ${tool.label}.`))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      center
      classNames={{ overlay: 'dashboard-modal-overlay' }}>
      <div className={styles.modal}>
        <div>
          <h3 className={styles.title}>
            {connected ? `Manage ${tool.label}` : `Connect ${tool.label}`}
          </h3>
          <p className={styles.muted}>
            {connected
              ? 'Saved keys are never shown. Leave a key blank to keep it.'
              : 'Paste the details from your account. Keys are stored encrypted and never shown again.'}
          </p>
        </div>
        {problem && <Alert variant="error">{problem}</Alert>}
        {tool.connectFields.map((field) =>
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
        <div className={styles.actions}>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={() => void save()}>
            {connected ? 'Save' : 'Connect'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

const RequestDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const requestId = useRef(crypto.randomUUID())

  const send = async () => {
    setSending(true)
    try {
      await sendSupportRequest({
        message: `Connected tools request: ${text.trim()}`,
        topic: 'idea',
        clientRequestId: requestId.current,
      })
      notify('success', 'Request sent. We reply in your support inbox.')
      onClose()
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not send the request.'))
    } finally {
      setSending(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      center
      classNames={{ overlay: 'dashboard-modal-overlay' }}>
      <div className={styles.modal}>
        <h3 className={styles.title}>Request a tool</h3>
        <TextArea
          title="Which tool, and which numbers should it give?"
          name="toolRequest"
          rows={4}
          maxLength={1000}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <div className={styles.actions}>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={sending}
            disabled={!text.trim()}
            onClick={() => void send()}>
            Send request
          </Button>
        </div>
      </div>
    </Modal>
  )
}

/** PMS-51: HR connects a tool once, then people pick it when they write a key result. */
export const ConnectedTools = () => {
  const { organizationId } = usePeopleAccess()
  const key = organizationId ? connectedToolsKey(organizationId) : null
  const { data, error, isLoading, mutate } = useSWR(key, fetchConnectedTools)
  const [managing, setManaging] = useState<ConnectedToolRow | null>(null)
  const [requesting, setRequesting] = useState(false)
  const [removing, setRemoving] = useState<ConnectedToolRow | null>(null)

  const saved = (next: ConnectedToolsData) =>
    void mutate(next, { revalidate: false })

  const disconnect = async () => {
    if (!organizationId || !removing) return
    try {
      saved(await disconnectTool(organizationId, removing.provider))
      notify('success', `${removing.label} disconnected.`)
    } catch (err) {
      notify('error', getErrorMessage(err, 'Could not disconnect the tool.'))
    } finally {
      setRemoving(null)
    }
  }

  const columns: ColumnDef<ConnectedToolRow>[] = [
    {
      key: 'tool',
      header: 'Tool',
      render: (row) => (
        <span className={styles.tool}>
          <span className={styles.strong}>{row.label}</span>
          {row.status === 'failing' && row.lastError && (
            <span className={styles.muted}>{row.lastError}</span>
          )}
          {row.status === 'connected' && row.lastSyncedAt && (
            <span className={styles.muted}>
              Refreshed {formatTimeAgo(row.lastSyncedAt)}
            </span>
          )}
        </span>
      ),
    },
    { key: 'usedFor', header: 'Used for', render: (row) => row.usedFor },
    {
      key: 'keyResults',
      header: 'Key results using it',
      render: (row) => row.keyResults,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Pill tone={STATUS[row.status].tone} size="sm">
          {STATUS[row.status].label}
        </Pill>
      ),
    },
    {
      key: 'action',
      header: '',
      align: 'right',
      render: (row) => (
        <span className={styles.rowActions}>
          {row.status !== 'not_connected' && (
            <Button variant="ghost" size="sm" onClick={() => setRemoving(row)}>
              Disconnect
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => setManaging(row)}>
            {row.status === 'not_connected' ? 'Connect' : 'Manage'}
          </Button>
        </span>
      ),
    },
  ]

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'Goal cycles', to: peoplePaths.goalCycles },
          { label: 'Connected tools' },
        ]}
      />
      <PageHero
        compact
        title="Connected tools"
        lead="Let key result numbers come straight from the tools your teams already use."
        actions={
          <Button variant="outline" pill onClick={() => setRequesting(true)}>
            Request a tool
          </Button>
        }
      />
      {error ? (
        <EmptyState
          title="Couldn't load connected tools"
          description="Something went wrong on our side. Refresh the page to try again."
        />
      ) : (
        <>
          <PagePanel
            flush
            title="Tools"
            hint="Connect a tool once, then people pick it when they write a key result.">
            <DataTable
              columns={columns}
              data={data?.tools ?? []}
              isLoading={isLoading}
              getRowKey={(row) => row.provider}
              ariaLabel="Connected tools"
              showRowNumber={false}
            />
          </PagePanel>
          {data && (
            <PagePanel
              title="Rules for numbers from tools"
              hint="These rules are the same for every company.">
              <ul className={styles.rules}>
                {rules(data.refreshHours).map((rule) => (
                  <li key={rule.name} className={styles.rule}>
                    <span className={styles.tool}>
                      <span className={styles.strong}>{rule.name}</span>
                      <span className={styles.muted}>{rule.detail}</span>
                    </span>
                    <span>{rule.value}</span>
                  </li>
                ))}
              </ul>
            </PagePanel>
          )}
        </>
      )}
      {managing && organizationId && (
        <ConnectDialog
          organizationId={organizationId}
          tool={managing}
          onClose={() => setManaging(null)}
          onSaved={saved}
        />
      )}
      {requesting && <RequestDialog onClose={() => setRequesting(false)} />}
      <ConfirmDialog
        open={!!removing}
        title={`Disconnect ${removing?.label ?? 'this tool'}?`}
        description="Key results that use it keep their last number, and their owners enter numbers by hand again."
        confirmLabel="Disconnect"
        variant="danger"
        onConfirm={() => void disconnect()}
        onCancel={() => setRemoving(null)}
      />
    </PageShell>
  )
}
