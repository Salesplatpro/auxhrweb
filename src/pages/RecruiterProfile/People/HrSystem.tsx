import React, { useEffect, useState } from 'react'
import { HiOutlineArrowPath, HiOutlineServerStack } from 'react-icons/hi2'
import { useNavigate } from 'react-router-dom'
import useSWR from 'swr'

import { Alert } from '@/components/feedback/Alert'
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { HeroAction, HeroGhost, PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ChoiceCard } from '@/components/ui/ChoiceCard'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Drawer } from '@/components/ui/Drawer/Drawer'
import { Pill, PillTone } from '@/components/ui/Pill'
import { ConnectFieldsDialog } from '@/features/people/components/connect/ConnectFieldsDialog'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { peoplePaths } from '@/features/people/paths'
import {
  connectHrSystem,
  decideHrDifference,
  disconnectHrSystem,
  fetchHrDifferences,
  fetchHrSystem,
  hrDifferencesKey,
  hrSystemKey,
  saveRecordsMode,
  testHrSystem,
} from '@/features/people/services/hrSystemService'
import {
  HrDifference,
  HrSystemView,
  RecordsMode,
} from '@/features/people/types'
import { formatTimeAgo } from '@/utils/calculateDaysFromCreation'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './HrSystem.module.scss'

type SystemRow = HrSystemView['systems'][number] & {
  status: 'connected' | 'failing' | 'not_connected'
}

const STATUS: Record<SystemRow['status'], { label: string; tone: PillTone }> = {
  connected: { label: 'Connected', tone: 'success' },
  failing: { label: 'Not answering', tone: 'danger' },
  not_connected: { label: 'Not connected', tone: 'neutral' },
}

const FIELD_LABEL: Record<HrDifference['field'], string> = {
  fullName: 'Name',
  jobTitle: 'Job title',
  department: 'Department',
  manager: 'Manager',
}

const RECORDS = [
  {
    name: 'Pay and benefits',
    detail: 'Set once and reused in offers and payslips',
  },
  { name: 'Signed documents', detail: 'Offer letters, NDAs and agreements' },
  { name: 'Performance data', detail: 'Goals, reports and reviews' },
]

const shortDate = (value: string) =>
  new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

const DifferencesDrawer: React.FC<{
  organizationId: string
  onClose: () => void
  onChanged: () => void
}> = ({ organizationId, onClose, onChanged }) => {
  const key = hrDifferencesKey(organizationId)
  const { data, isLoading, mutate } = useSWR(key, fetchHrDifferences)
  const [busy, setBusy] = useState<string | null>(null)

  const decide = async (row: HrDifference, decision: 'keep' | 'apply') => {
    setBusy(row.id)
    try {
      await mutate(await decideHrDifference(organizationId, row.id, decision), {
        revalidate: false,
      })
      onChanged()
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not save this choice.'))
    } finally {
      setBusy(null)
    }
  }

  const columns: ColumnDef<HrDifference>[] = [
    {
      key: 'person',
      header: 'Person',
      render: (row) => (
        <span className={styles.stack}>
          <span className={styles.strong}>{row.staffName}</span>
          <span className={styles.muted}>{FIELD_LABEL[row.field]}</span>
        </span>
      ),
    },
    {
      key: 'auxhr',
      header: 'In AuxHR',
      render: (row) => row.auxhrValue ?? 'Not set',
    },
    {
      key: 'hr',
      header: 'In your HR system',
      render: (row) => row.hrValue ?? 'Not set',
    },
    {
      key: 'action',
      header: '',
      align: 'right',
      render: (row) => (
        <span className={styles.rowActions}>
          <Button
            size="sm"
            variant="outline"
            disabled={busy !== null}
            onClick={() => void decide(row, 'keep')}>
            Keep AuxHR
          </Button>
          <Button
            size="sm"
            loading={busy === row.id}
            disabled={busy !== null}
            onClick={() => void decide(row, 'apply')}>
            Use HR system
          </Button>
        </span>
      ),
    },
  ]

  return (
    <Drawer
      open
      size="lg"
      title="Differences to decide"
      subtitle="AuxHR changes a person only when you choose the HR system's value."
      onClose={onClose}>
      <DataTable
        columns={columns}
        data={data ?? []}
        isLoading={isLoading}
        getRowKey={(row) => row.id}
        ariaLabel="Differences to decide"
        showRowNumber={false}
        emptyState={
          <EmptyState
            title="Nothing to decide"
            description="AuxHR and your HR system agree."
          />
        }
      />
    </Drawer>
  )
}

/** GAP-01: keep an existing HR system as the record for people and reporting lines. */
export const HrSystem = () => {
  const navigate = useNavigate()
  const { organizationId } = usePeopleAccess()
  const { data, error, mutate } = useSWR(
    organizationId ? hrSystemKey(organizationId) : null,
    fetchHrSystem,
  )
  const [mode, setMode] = useState<RecordsMode>('auxhr')
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [managing, setManaging] = useState<SystemRow | null>(null)
  const [removing, setRemoving] = useState<SystemRow | null>(null)
  const [reviewing, setReviewing] = useState(false)

  useEffect(() => {
    if (data) setMode(data.mode)
  }, [data?.mode])

  const saved = (next: HrSystemView) => void mutate(next, { revalidate: false })

  const saveMode = async () => {
    if (!organizationId) return
    setSaving(true)
    try {
      saved(await saveRecordsMode(organizationId, mode))
      notify('success', 'Saved.')
    } catch (err) {
      notify('error', getErrorMessage(err, 'Could not save this choice.'))
    } finally {
      setSaving(false)
    }
  }

  const test = async () => {
    if (!organizationId) return
    setTesting(true)
    try {
      const result = await testHrSystem(organizationId)
      notify(
        'success',
        `The connection works. It sees ${result.people} current people and ${result.leavers} leavers.`,
      )
    } catch (err) {
      notify('error', getErrorMessage(err, 'The connection did not work.'))
    } finally {
      setTesting(false)
      void mutate()
    }
  }

  const disconnect = async () => {
    if (!organizationId || !removing) return
    try {
      saved(await disconnectHrSystem(organizationId, removing.provider))
      notify('success', `${removing.label} disconnected.`)
    } catch (err) {
      notify('error', getErrorMessage(err, 'Could not disconnect it.'))
    } finally {
      setRemoving(null)
    }
  }

  const connection = data?.connection ?? null
  const rows: SystemRow[] = (data?.systems ?? []).map((system) => ({
    ...system,
    status:
      connection?.provider === system.provider
        ? connection.status
        : 'not_connected',
  }))

  const columns: ColumnDef<SystemRow>[] = [
    {
      key: 'system',
      header: 'System',
      render: (row) => (
        <span className={styles.stack}>
          <span className={styles.strong}>{row.label}</span>
          {row.status === 'failing' && connection?.lastError && (
            <span className={styles.muted}>{connection.lastError}</span>
          )}
        </span>
      ),
    },
    {
      key: 'brings',
      header: 'What it brings in',
      hideBelow: 768,
      render: () => data?.bringsIn,
    },
    {
      key: 'synced',
      header: 'Last sync',
      hideBelow: 640,
      render: (row) =>
        row.status !== 'not_connected' && connection?.lastSyncedAt
          ? formatTimeAgo(connection.lastSyncedAt)
          : 'Not synced yet',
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
      render: (row) =>
        row.status === 'not_connected' ? (
          <Button
            size="sm"
            variant="outline"
            disabled={!!connection}
            onClick={() => setManaging(row)}>
            Connect
          </Button>
        ) : (
          <span className={styles.rowActions}>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setManaging(row)}>
              Manage
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setRemoving(row)}>
              Disconnect
            </Button>
          </span>
        ),
    },
  ]

  const summary = connection?.lastSummary
  const recordRows = [
    {
      name: 'People and reporting lines',
      detail: 'Joiners, movers and leavers',
      source: data?.mode === 'hr_system' ? 'Your HR system' : 'AuxHR',
    },
    ...RECORDS.map((record) => ({ ...record, source: 'AuxHR' })),
  ]

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'Employees', to: peoplePaths.employees },
          { label: 'Connect your HR system' },
        ]}
      />
      <PageHero
        compact
        title="Connect your HR system"
        lead="Keep your current HR system, and AuxHR keeps up with it."
        actions={
          <>
            {connection && (
              <HeroGhost onClick={() => void test()}>
                {testing ? 'Testing…' : 'Test connection'}
              </HeroGhost>
            )}
            <HeroAction onClick={() => void saveMode()}>
              {saving ? 'Saving…' : 'Save changes'}
            </HeroAction>
          </>
        }
      />
      {error ? (
        <EmptyState
          title="Couldn't load this page"
          description="Something went wrong on our side. Refresh the page to try again."
        />
      ) : (
        <>
          <PagePanel
            title="How AuxHR runs for your company"
            hint="Choose one. You can change this later.">
            <div
              className={styles.choices}
              role="radiogroup"
              aria-label="How AuxHR runs">
              <ChoiceCard
                name="recordsMode"
                value="auxhr"
                checked={mode === 'auxhr'}
                onSelect={() => setMode('auxhr')}
                icon={<HiOutlineServerStack />}
                title="AuxHR holds the records"
                description="You add and change people here."
              />
              <ChoiceCard
                name="recordsMode"
                value="hr_system"
                checked={mode === 'hr_system'}
                onSelect={() => setMode('hr_system')}
                icon={<HiOutlineArrowPath />}
                title="Connect my existing HR system"
                description="Your HR system stays the record for people and reporting lines. AuxHR adds joiners, archives leavers and asks you about anything else."
              />
            </div>
          </PagePanel>

          <PagePanel
            flush
            title="Your HR systems"
            hint="Connect one. AuxHR reads people and reporting lines from it.">
            <DataTable
              columns={columns}
              data={rows}
              isLoading={!data}
              getRowKey={(row) => row.provider}
              ariaLabel="Your HR systems"
              showRowNumber={false}
            />
          </PagePanel>

          <PagePanel
            title="Another system"
            hint="Upload a spreadsheet each time"
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate(peoplePaths.importStaff)}>
                Upload
              </Button>
            }>
            <span className={styles.muted}>
              {data?.lastUpload
                ? `Last upload ${shortDate(data.lastUpload)}`
                : 'No uploads yet'}
            </span>
          </PagePanel>

          <PagePanel
            flush
            title="Which system is the record"
            hint="Pay, documents and performance always stay in AuxHR.">
            <DataTable
              columns={[
                {
                  key: 'name',
                  header: 'Records',
                  render: (row) => (
                    <span className={styles.stack}>
                      <span className={styles.strong}>{row.name}</span>
                      <span className={styles.muted}>{row.detail}</span>
                    </span>
                  ),
                },
                {
                  key: 'source',
                  header: 'Record',
                  align: 'right',
                  render: (row) => row.source,
                },
              ]}
              data={recordRows}
              getRowKey={(row) => row.name}
              ariaLabel="Which system is the record"
              showRowNumber={false}
            />
          </PagePanel>

          <PagePanel
            title="When the two systems disagree"
            hint="AuxHR never overwrites a person on its own.">
            <div className={styles.stack}>
              <span className={styles.strong}>
                A person differs from the HR system
              </span>
              <span className={styles.muted}>
                {data?.openDifferences
                  ? `${data.openDifferences} differences wait for you to decide.`
                  : 'Nothing waits for you to decide.'}
              </span>
              <div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!data?.openDifferences}
                  onClick={() => setReviewing(true)}>
                  Review
                </Button>
              </div>
              <span className={styles.strong}>
                A new joiner appears in the HR system
              </span>
              <span className={styles.muted}>
                Added in AuxHR automatically, with their onboarding plan.
              </span>
              <span className={styles.strong}>
                A leaver appears in the HR system
              </span>
              <span className={styles.muted}>
                Archived in AuxHR automatically, never deleted.
              </span>
              {summary && summary.skipped.length > 0 && (
                <Alert variant="warning">
                  The last sync could not add or archive{' '}
                  {summary.skipped.length} people:{' '}
                  {summary.skipped
                    .map((row) => `${row.person} (${row.problem})`)
                    .join('; ')}
                </Alert>
              )}
            </div>
          </PagePanel>

          <PagePanel title="How often AuxHR checks">
            <span className={styles.muted}>
              Every {data?.syncHours ?? 6} hours, and when you open this page,
              while your HR system is the record.
            </span>
          </PagePanel>
        </>
      )}
      {managing && organizationId && (
        <ConnectFieldsDialog
          label={managing.label}
          fields={managing.connectFields}
          settings={
            connection?.provider === managing.provider
              ? connection.settings
              : {}
          }
          connected={managing.status !== 'not_connected'}
          onSubmit={async (values) =>
            saved(
              await connectHrSystem(organizationId, managing.provider, values),
            )
          }
          onClose={() => setManaging(null)}
        />
      )}
      {reviewing && organizationId && (
        <DifferencesDrawer
          organizationId={organizationId}
          onClose={() => setReviewing(false)}
          onChanged={() => void mutate()}
        />
      )}
      <ConfirmDialog
        open={!!removing}
        title={`Disconnect ${removing?.label ?? 'this system'}?`}
        description="Syncing stops and open differences are dropped. People already in AuxHR stay."
        confirmLabel="Disconnect"
        variant="danger"
        onConfirm={() => void disconnect()}
        onCancel={() => setRemoving(null)}
      />
    </PageShell>
  )
}
