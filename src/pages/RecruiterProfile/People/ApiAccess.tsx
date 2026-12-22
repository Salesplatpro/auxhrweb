import React, { useState } from 'react'
import useSWR from 'swr'

import { Alert } from '@/components/feedback/Alert'
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Pill, PillTone } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import {
  ApiKeyRow,
  WebhookRow,
  WebhookState,
} from '@/features/people/apiAccessTypes'
import {
  AddWebhookDialog,
  CreateKeyDialog,
} from '@/features/people/components/ApiAccessDialogs'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { peoplePaths } from '@/features/people/paths'
import {
  apiAccessKey,
  fetchApiAccess,
  removeWebhook,
  revokeApiKey,
} from '@/features/people/services/apiAccessService'
import { formatDateTime } from '@/features/people/utils/formatDate'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './ApiAccess.module.scss'

const DELIVERY: Record<WebhookState, { tone: PillTone; label: string }> = {
  delivered: { tone: 'success', label: 'Delivered' },
  retrying: { tone: 'warning', label: 'Failed, retrying' },
  failed: { tone: 'danger', label: 'Failed' },
}

const SAFETY = [
  {
    rule: 'Keys cannot read pay, ratings, reviews or contracts.',
    detail: 'Those never leave the product.',
    state: 'Always',
  },
  {
    rule: 'Every call is written to the access log.',
    detail: 'You see it under the key’s name.',
    state: 'On',
  },
  {
    rule: 'Notices carry ids and counts only.',
    detail: 'Private goals are never announced.',
    state: 'Always',
  },
]

type Secret = { title: string; value: string }

/** PMS-65: keys and webhooks for the company's other systems. */
export const ApiAccess = () => {
  const { organizationId } = usePeopleAccess()
  const { data, isLoading, error, mutate } = useSWR(
    organizationId ? apiAccessKey(organizationId) : null,
    fetchApiAccess,
  )
  const [dialog, setDialog] = useState<'key' | 'webhook' | null>(null)
  const [secret, setSecret] = useState<Secret | null>(null)
  const [revoking, setRevoking] = useState<ApiKeyRow | null>(null)
  const [isBusy, setIsBusy] = useState(false)

  const revoke = async () => {
    if (!organizationId || !revoking) return
    setIsBusy(true)
    try {
      await revokeApiKey(organizationId, revoking.id)
      notify('success', 'Key revoked. It stops working now.')
      setRevoking(null)
      await mutate()
    } catch (err) {
      notify('error', getErrorMessage(err, 'Could not revoke the key.'))
    } finally {
      setIsBusy(false)
    }
  }

  const remove = async (hook: WebhookRow) => {
    if (!organizationId) return
    try {
      await removeWebhook(organizationId, hook.id)
      notify('success', 'Webhook removed.')
      await mutate()
    } catch (err) {
      notify('error', getErrorMessage(err, 'Could not remove the webhook.'))
    }
  }

  const keyColumns: ColumnDef<ApiKeyRow>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (row) => (
        <div className={styles.cell}>
          <strong>{row.name}</strong>
          <span className={styles.muted}>{row.keyPrefix}…</span>
        </div>
      ),
    },
    { key: 'scope', header: 'Scope', render: (row) => row.scopeLabel },
    {
      key: 'used',
      header: 'Last used',
      render: (row) =>
        row.lastUsedAt ? formatDateTime(row.lastUsedAt) : 'Never',
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Pill tone={row.status === 'active' ? 'success' : 'neutral'} size="sm">
          {row.status === 'active' ? 'Active' : 'Revoked'}
        </Pill>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (row) =>
        row.status === 'active' ? (
          <Button size="sm" variant="ghost" onClick={() => setRevoking(row)}>
            Revoke
          </Button>
        ) : null,
    },
  ]

  const hookColumns: ColumnDef<WebhookRow>[] = [
    { key: 'event', header: 'Event', render: (row) => row.eventLabel },
    {
      key: 'url',
      header: 'Sent to',
      render: (row) => <span className={styles.url}>{row.url}</span>,
    },
    {
      key: 'delivery',
      header: 'Last delivery',
      render: (row) =>
        row.lastStatus ? (
          <div className={styles.cell}>
            <Pill tone={DELIVERY[row.lastStatus].tone} size="sm">
              {DELIVERY[row.lastStatus].label}
            </Pill>
            {row.lastDeliveryAt && (
              <span className={styles.muted}>
                {formatDateTime(row.lastDeliveryAt)}
              </span>
            )}
          </div>
        ) : (
          <span className={styles.muted}>Nothing sent yet</span>
        ),
    },
    {
      key: 'actions',
      header: '',
      render: (row) => (
        <Button size="sm" variant="ghost" onClick={() => void remove(row)}>
          Remove
        </Button>
      ),
    },
  ]

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Org chart', to: peoplePaths.orgChart },
          { label: 'API and webhooks' },
        ]}
      />
      <PageHero
        compact
        kicker="People"
        title="API and webhooks"
        lead="Let your other systems read your people and department totals, and hear when something happens."
        actions={
          <Button
            disabled={!data || data.keys.length >= data.limits.keys}
            onClick={() => setDialog('key')}>
            Create a key
          </Button>
        }
      />
      {isLoading ? (
        <Spinner />
      ) : error || !data || !organizationId ? (
        <EmptyState
          title="Couldn't load API access"
          description="Only the company's creator can see this page."
        />
      ) : (
        <>
          {secret && (
            <Alert variant="info" title={secret.title}>
              Copy it now. It is shown once and cannot be read again.
              <code className={styles.code}>{secret.value}</code>
            </Alert>
          )}
          <PagePanel
            title="API keys"
            hint="Keys can only read what their scope allows.">
            {data.keys.length === 0 ? (
              <EmptyState
                title="No keys yet"
                description="Create a key for each system that needs to read from AuxHR."
              />
            ) : (
              <DataTable
                columns={keyColumns}
                data={data.keys}
                getRowKey={(row) => row.id}
                ariaLabel="API keys"
                showRowNumber={false}
                variant="plain"
                stackOnMobile
              />
            )}
          </PagePanel>
          <PagePanel
            title="Webhooks"
            hint="Sent when something happens. A failed notice is tried again after 1, 5, 30, 120 and 360 minutes.">
            <div className={styles.stack}>
              {data.webhooks.length > 0 && (
                <DataTable
                  columns={hookColumns}
                  data={data.webhooks}
                  getRowKey={(row) => row.id}
                  ariaLabel="Webhooks"
                  showRowNumber={false}
                  variant="plain"
                  stackOnMobile
                />
              )}
              <div>
                <Button variant="outline" onClick={() => setDialog('webhook')}>
                  Add a webhook
                </Button>
              </div>
            </div>
          </PagePanel>
          <PagePanel title="Safety">
            <DataTable
              columns={[
                { key: 'rule', header: 'Rule', render: (row) => row.rule },
                { key: 'detail', header: '', render: (row) => row.detail },
                {
                  key: 'state',
                  header: '',
                  render: (row) => (
                    <Pill tone="success" size="sm">
                      {row.state}
                    </Pill>
                  ),
                },
              ]}
              data={SAFETY}
              getRowKey={(row) => row.rule}
              ariaLabel="Safety"
              showRowNumber={false}
              variant="plain"
              stackOnMobile
            />
          </PagePanel>
          {dialog === 'key' && (
            <CreateKeyDialog
              organizationId={organizationId}
              scopes={data.scopes}
              onCancel={() => setDialog(null)}
              onCreated={(key) => {
                setDialog(null)
                setSecret({ title: 'Your new key', value: key })
                void mutate()
              }}
            />
          )}
          {dialog === 'webhook' && (
            <AddWebhookDialog
              organizationId={organizationId}
              onCancel={() => setDialog(null)}
              onCreated={(value) => {
                setDialog(null)
                setSecret({
                  title: 'Signing secret for the new webhook',
                  value,
                })
                void mutate()
              }}
            />
          )}
          <ConfirmDialog
            open={!!revoking}
            title="Revoke this key?"
            description={`${
              revoking?.name ?? 'This key'
            } stops working at once. This cannot be undone.`}
            confirmLabel="Revoke"
            variant="danger"
            isConfirming={isBusy}
            onConfirm={() => void revoke()}
            onCancel={() => setRevoking(null)}
          />
        </>
      )}
    </PageShell>
  )
}
