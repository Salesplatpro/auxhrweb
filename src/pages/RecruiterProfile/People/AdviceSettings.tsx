import React, { useState } from 'react'
import { Link } from 'react-router-dom'

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { Select } from '@/components/forms/Select'
import { TextInput } from '@/components/forms/TextInput'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import {
  AdviceCoach,
  AdviceLevel,
  AdviceSettings as Settings,
  CoachScope,
} from '@/features/people/adviceTypes'
import { useAdviceSettings } from '@/features/people/hooks/useAdviceSettings'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { peoplePaths } from '@/features/people/paths'
import {
  addAdviceCoach,
  removeAdviceCoach,
} from '@/features/people/services/adviceService'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './AdviceSettings.module.scss'

const SCOPE_LABEL: Record<CoachScope, string> = {
  goals: 'Goals only',
  goals_reports: 'Goals and reports',
}

const LEVEL_COLUMNS: ColumnDef<AdviceLevel>[] = [
  { key: 'name', header: 'Level', render: (row) => row.name },
  { key: 'people', header: 'People', render: (row) => row.people },
  {
    key: 'advice',
    header: 'Advice',
    render: (row) => (
      <Pill tone={row.aiAdvice ? 'success' : 'neutral'} size="sm">
        {row.aiAdvice ? 'On' : 'Off'}
      </Pill>
    ),
  },
]

const AddCoachDialog: React.FC<{
  organizationId: string
  settings: Settings
  onDone: () => void
  onCancel: () => void
}> = ({ organizationId, settings, onDone, onCancel }) => {
  const [staffId, setStaffId] = useState('')
  const [memberId, setMemberId] = useState('')
  const [scope, setScope] = useState<CoachScope>('goals')
  const [since, setSince] = useState('')
  const [until, setUntil] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const save = async () => {
    setIsSaving(true)
    try {
      await addAdviceCoach(organizationId, {
        staffId,
        coachMemberId: memberId,
        scope,
        since,
        until: until || null,
      })
      notify('success', 'Coach added. They have been told.')
      onDone()
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not add this coach.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <ConfirmDialog
      open
      title="Add a coach"
      description="They can read this executive's goals, and reports if you allow it. Every read is written to the access log."
      confirmLabel="Add coach"
      confirmDisabled={!staffId || !memberId || !since}
      isConfirming={isSaving}
      onConfirm={() => void save()}
      onCancel={onCancel}>
      <div className={styles.stack}>
        <Select
          label="Executive"
          name="coachExecutive"
          placeholder="Choose an executive"
          value={staffId || null}
          options={settings.executives.map((row) => ({
            value: row.staffId,
            label: row.fullName,
          }))}
          onChange={setStaffId}
        />
        <Select
          label="Coach"
          name="coachMember"
          placeholder="Choose a company member"
          value={memberId || null}
          options={settings.members.map((row) => ({
            value: row.memberId,
            label: row.name,
          }))}
          onChange={setMemberId}
        />
        <Select
          label="Can read"
          name="coachScope"
          value={scope}
          options={(Object.keys(SCOPE_LABEL) as CoachScope[]).map((value) => ({
            value,
            label: SCOPE_LABEL[value],
          }))}
          onChange={(value) => setScope(value as CoachScope)}
        />
        <div className={styles.fields}>
          <TextInput
            title="Since"
            name="coachSince"
            label="Since"
            type="date"
            value={since}
            onChange={(event) => setSince(event.target.value)}
          />
          <TextInput
            title="Until"
            name="coachUntil"
            label="Until (optional)"
            type="date"
            value={until}
            onChange={(event) => setUntil(event.target.value)}
          />
        </div>
      </div>
    </ConfirmDialog>
  )
}

/** GAP-15: which levels get weekly AI advice, and who may coach an executive. */
export const AdviceSettings = () => {
  const { organizationId } = usePeopleAccess()
  const { settings, isLoading, hasError, mutate } =
    useAdviceSettings(organizationId)
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<AdviceCoach | null>(null)
  const [isRemoving, setIsRemoving] = useState(false)

  const remove = async () => {
    if (!organizationId || !removing) return
    setIsRemoving(true)
    try {
      await removeAdviceCoach(organizationId, removing.id)
      notify('success', 'Coach removed. They can no longer read.')
      setRemoving(null)
      await mutate()
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not remove this coach.'))
    } finally {
      setIsRemoving(false)
    }
  }

  const coachColumns: ColumnDef<AdviceCoach>[] = [
    { key: 'coach', header: 'Coach', render: (row) => row.coachName },
    {
      key: 'executive',
      header: 'Executive',
      render: (row) => row.executiveName,
    },
    {
      key: 'scope',
      header: 'Can read',
      render: (row) => SCOPE_LABEL[row.scope],
    },
    {
      key: 'since',
      header: 'Since',
      render: (row) => formatDateOnly(row.since),
    },
    {
      key: 'until',
      header: 'Until',
      render: (row) => (
        <>
          {row.until ? formatDateOnly(row.until) : 'No end date'}
          {!row.active && (
            <>
              {' '}
              <Pill tone="neutral" size="sm">
                Not active
              </Pill>
            </>
          )}
        </>
      ),
    },
    {
      key: 'remove',
      header: '',
      render: (row) => (
        <Button size="sm" variant="ghost" onClick={() => setRemoving(row)}>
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
          { label: 'Weekly AI advice' },
        ]}
      />
      <PageHero
        compact
        kicker="People"
        title="Weekly AI advice"
        lead="Advice is written for the person only. It is advice only and never changes a rating or a record."
        actions={
          <Link to={peoplePaths.aiEfficiency}>
            <Button variant="outline">AI efficiency report</Button>
          </Link>
        }
      />
      {isLoading ? (
        <Spinner />
      ) : hasError || !settings || !organizationId ? (
        <EmptyState
          title="Couldn't load advice settings"
          description="Something went wrong on our side. Refresh the page to try again."
        />
      ) : (
        <>
          <PagePanel
            title="Advice by level"
            hint="People marked as executives never get advice, whatever their level.">
            <DataTable
              columns={LEVEL_COLUMNS}
              data={settings.levels}
              getRowKey={(row) => row.id}
              ariaLabel="Advice by level"
              showRowNumber={false}
              variant="plain"
              stackOnMobile
            />
            <p>
              Switch advice on or off for a level on the{' '}
              <Link to={peoplePaths.levels}>Levels page</Link>. A change from HR
              waits for the owner to approve it.
            </p>
          </PagePanel>
          <PagePanel
            title="Coaches with read access"
            hint="A coach reads one executive's goals, and reports if you allow it, for a period. Every read is written to the access log."
            action={
              <Button onClick={() => setAdding(true)}>Add a coach</Button>
            }>
            {settings.coaches.length === 0 ? (
              <EmptyState
                title="No coaches yet"
                description="Nobody can read an executive's goals as a coach."
              />
            ) : (
              <DataTable
                columns={coachColumns}
                data={settings.coaches}
                getRowKey={(row) => row.id}
                ariaLabel="Coaches"
                showRowNumber={false}
                variant="plain"
                stackOnMobile
              />
            )}
          </PagePanel>
          {adding && (
            <AddCoachDialog
              organizationId={organizationId}
              settings={settings}
              onCancel={() => setAdding(false)}
              onDone={() => {
                setAdding(false)
                void mutate()
              }}
            />
          )}
          {removing && (
            <ConfirmDialog
              open
              title={`Remove ${removing.coachName}?`}
              description={`They will no longer be able to read ${removing.executiveName}.`}
              confirmLabel="Remove"
              isConfirming={isRemoving}
              onConfirm={() => void remove()}
              onCancel={() => setRemoving(null)}
            />
          )}
        </>
      )}
    </PageShell>
  )
}
