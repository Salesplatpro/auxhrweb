import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { Alert } from '@/components/feedback/Alert'
import { Select } from '@/components/forms/Select'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Avatar, Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Dropzone } from '@/components/ui/Dropzone/Dropzone'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import { StepRail } from '@/components/ui/StepRail'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { useStaffOptions } from '@/features/people/hooks/useStaffData'
import { useLadder, useOrganogram } from '@/features/people/hooks/useStructure'
import { peoplePaths } from '@/features/people/paths'
import {
  confirmOrganogram,
  discardOrganogram,
  updateOrganogramRow,
  uploadOrganogram,
} from '@/features/people/services/structureService'
import {
  OrganogramConfirmResult,
  OrganogramDraft,
  OrganogramRow,
  OrganogramRowChange,
} from '@/features/people/structureTypes'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { plural } from '@/features/people/utils/ladder'
import { nameParts } from '@/features/people/utils/nameParts'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './ImportOrganogram.module.scss'
import { LineImportDialog } from './LineImportDialog'

const TOP = '__top__'
const NOT_FOUND = '__not_found__'
const ACCEPT =
  '.pdf,.png,.jpg,.jpeg,.webp,.csv,application/pdf,image/png,image/jpeg,image/webp,text/csv'

const STEPS = [
  { title: 'Upload file', description: '' },
  { title: 'Review AI draft', description: '' },
  { title: 'Confirm and create chart', description: '' },
]

export const fileSize = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`

const fileBadge = (mimeType: string) =>
  mimeType === 'application/pdf'
    ? 'PDF'
    : mimeType.startsWith('image/')
    ? 'Image'
    : 'CSV'

const draftSummary = (draft: OrganogramDraft) =>
  `${plural(draft.peopleFound, 'person', 'people')} found, and ${plural(
    draft.linesToCheck,
    'line needs',
    'lines need',
  )} a check`

export const ImportOrganogram = () => {
  const navigate = useNavigate()
  const { organizationId } = usePeopleAccess()
  const { draft, isLoading, hasError, mutate } = useOrganogram(organizationId)
  const { ladder } = useLadder(organizationId)
  const { options: staff } = useStaffOptions(organizationId)
  const [files, setFiles] = useState<File[]>([])
  const [isReading, setIsReading] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [result, setResult] = useState<OrganogramConfirmResult | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [replacing, setReplacing] = useState(false)

  const current = staff.filter((person) => person.status !== 'ended')
  const staffOptions = current.map((person) => ({
    value: person.id,
    label: person.fullName,
    description: person.jobTitle,
  }))
  const levelOptions = (ladder?.levels ?? []).map((level) => ({
    value: level.id,
    label: level.name,
  }))

  const read = async (file: File) => {
    if (!organizationId) return
    setIsReading(true)
    try {
      const next = await uploadOrganogram(organizationId, file)
      await mutate(next, { revalidate: false })
      setFiles([])
      setReplacing(false)
    } catch (err) {
      notify(
        'error',
        getErrorMessage(err, 'We could not read this organogram.'),
      )
    } finally {
      setIsReading(false)
    }
  }

  const change = async (
    row: OrganogramRow,
    patch: Omit<OrganogramRowChange, 'version'>,
  ) => {
    if (!organizationId || !draft) return
    setBusy(row.key)
    try {
      const next = await updateOrganogramRow(organizationId, row.key, {
        version: draft.version,
        ...patch,
      })
      await mutate(next, { revalidate: false })
    } catch (err) {
      notify('error', getErrorMessage(err, 'We could not save this row.'))
      await mutate()
    } finally {
      setBusy(null)
    }
  }

  const discard = async (leave: boolean) => {
    if (!organizationId) return
    setBusy('discard')
    try {
      if (draft) await discardOrganogram(organizationId)
      await mutate(null, { revalidate: false })
      if (leave) navigate(peoplePaths.orgChart)
    } catch (err) {
      notify('error', getErrorMessage(err, 'We could not discard the draft.'))
    } finally {
      setBusy(null)
    }
  }

  const confirm = async () => {
    if (!organizationId || !draft) return
    setBusy('confirm')
    try {
      const outcome = await confirmOrganogram(organizationId, draft.version)
      await mutate(null, { revalidate: false })
      notify(
        'success',
        `${plural(outcome.applied, 'person', 'people')} added to the chart.`,
      )
      if (outcome.skipped.length === 0) navigate(peoplePaths.orgChart)
      else setResult(outcome)
    } catch (err) {
      notify('error', getErrorMessage(err, 'We could not create the chart.'))
      await mutate()
    } finally {
      setBusy(null)
    }
  }

  const columns: ColumnDef<OrganogramRow>[] = [
    {
      key: 'person',
      header: 'Person',
      render: (row) => (
        <div className={styles.person}>
          <Avatar {...nameParts(row.name)} size="sm" />
          <div className={styles.who}>
            <span className={styles.strong}>{row.name}</span>
            {row.title && <span className={styles.muted}>{row.title}</span>}
            {!row.staffId && (
              <Select
                name={`staff-${row.key}`}
                placeholder="Not on your staff. Choose who this is"
                searchable
                options={staffOptions}
                value={null}
                disabled={busy !== null}
                onChange={(value) => void change(row, { staffId: value })}
              />
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'level',
      header: 'Level',
      render: (row) => (
        <Select
          name={`level-${row.key}`}
          placeholder={
            row.levelName ? `${row.levelName}, not matched` : 'Choose a level'
          }
          options={levelOptions}
          value={row.levelId}
          error={row.levelId ? undefined : ' '}
          disabled={busy !== null}
          onChange={(value) => void change(row, { levelId: value })}
        />
      ),
    },
    {
      key: 'manager',
      header: 'Reports to',
      render: (row) => {
        const missing = !!row.managerName && !row.managerStaffId
        return (
          <Select
            name={`manager-${row.key}`}
            searchable
            options={[
              { value: TOP, label: 'None, top of chart' },
              ...(missing ? [{ value: NOT_FOUND, label: 'Not found' }] : []),
              ...staffOptions.filter((option) => option.value !== row.staffId),
            ]}
            value={row.managerStaffId ?? (missing ? NOT_FOUND : TOP)}
            error={missing ? ' ' : undefined}
            disabled={busy !== null}
            onChange={(value) => {
              if (value === NOT_FOUND) return
              void change(row, { managerStaffId: value === TOP ? null : value })
            }}
          />
        )
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Pill tone={row.status === 'matched' ? 'success' : 'warning'} size="sm">
          {row.status === 'matched' ? 'Matched' : 'Check'}
        </Pill>
      ),
    },
  ]

  const uploader = (
    <PagePanel
      title="Upload your organogram"
      hint="A PDF, a picture of the chart, or a CSV file.">
      <Dropzone
        files={files}
        accept={ACCEPT}
        maxFiles={1}
        disabled={isReading}
        label="Drop your organogram here"
        onAdd={(added) => {
          setFiles(added.slice(0, 1))
          if (added[0]) void read(added[0])
        }}
        onRemove={() => setFiles([])}
      />
      {isReading && (
        <div className={styles.reading}>
          <Spinner />
          <span className={styles.muted}>
            AuxHR is reading your organogram.
          </span>
        </div>
      )}
      <div className={styles.footer}>
        <span className={styles.muted}>
          Already have a list of people and their managers?
        </span>
        <Button variant="outline" size="sm" onClick={() => setSheetOpen(true)}>
          Import reporting lines from a spreadsheet
        </Button>
      </div>
    </PagePanel>
  )

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Org chart', to: peoplePaths.orgChart },
          { label: 'Import organogram' },
        ]}
      />
      <PageHero
        compact
        title="Import your organogram"
        lead="Upload your organogram and AuxHR drafts the levels and reporting lines for you. You review every line before anything is saved."
        actions={
          <Button
            variant="outline"
            loading={busy === 'discard'}
            onClick={() => void discard(true)}>
            Cancel import
          </Button>
        }
      />
      <StepRail
        label="Import steps"
        steps={STEPS}
        current={result ? 2 : draft ? 1 : 0}
      />
      {isLoading ? (
        <Spinner />
      ) : hasError ? (
        <EmptyState
          title="We could not load the import"
          description="Check your connection and try again."
          action={<Button onClick={() => void mutate()}>Try again</Button>}
        />
      ) : result ? (
        <PagePanel
          title="Chart created"
          hint={`${plural(
            result.applied,
            'person',
            'people',
          )} added to the chart.`}>
          <Alert variant="warning">
            {plural(result.skipped.length, 'row was', 'rows were')} left out.
            You can set these on each person&apos;s page.
          </Alert>
          <ul className={styles.skipped}>
            {result.skipped.map((item, index) => (
              <li key={`${item.name}-${index}`}>
                <span className={styles.strong}>{item.name}</span>
                <span className={styles.muted}>{item.problem}</span>
              </li>
            ))}
          </ul>
          <Button
            variant="ink"
            pill
            onClick={() => navigate(peoplePaths.orgChart)}>
            Go to the org chart
          </Button>
        </PagePanel>
      ) : !draft || replacing ? (
        uploader
      ) : (
        <div className={styles.layout}>
          <PagePanel
            className={styles.side}
            title="Your organogram"
            hint={`Uploaded ${formatDateOnly(draft.uploadedAt)}`}>
            <div className={styles.fileRow}>
              <Pill tone="danger" size="sm">
                {fileBadge(draft.mimeType)}
              </Pill>
              <span className={styles.strong}>{draft.fileName}</span>
              <span className={styles.muted}>{fileSize(draft.fileSize)}</span>
            </div>
            <Button
              variant="outline"
              fullWidth
              onClick={() => setReplacing(true)}>
              Replace file
            </Button>
            <dl className={styles.stats}>
              <div>
                <dt>People found</dt>
                <dd>{draftSummary(draft)}</dd>
              </div>
              <div>
                <dt>Levels matched</dt>
                <dd>
                  {draft.levelsMatched} of {draft.levelsFound}
                </dd>
              </div>
              <div>
                <dt>Lines to check</dt>
                <dd
                  className={
                    draft.linesToCheck > 0 ? styles.caution : undefined
                  }>
                  {draft.linesToCheck}
                </dd>
              </div>
            </dl>
          </PagePanel>
          <PagePanel
            title="AI draft of your structure"
            hint={draftSummary(draft)}
            action={
              <Pill tone="violet" size="sm">
                AI-generated
              </Pill>
            }>
            <Alert variant="warning">
              This draft was made by AI and can be wrong. Check every line.
              Nothing is saved until you confirm.
            </Alert>
            <DataTable
              ariaLabel="AI draft of your structure"
              columns={columns}
              data={draft.rows}
              getRowKey={(row) => row.key}
              allowOverflow
            />
            <div className={styles.footer}>
              <span className={styles.muted}>
                Rows marked Check are included only after you pick a manager.
              </span>
              <div className={styles.actions}>
                <Button
                  variant="outline"
                  loading={busy === 'discard'}
                  disabled={busy !== null}
                  onClick={() => void discard(false)}>
                  Discard draft
                </Button>
                <Button
                  variant="ink"
                  pill
                  loading={busy === 'confirm'}
                  disabled={
                    busy !== null || draft.linesToCheck === draft.peopleFound
                  }
                  onClick={() => void confirm()}>
                  Confirm and create chart
                </Button>
              </div>
            </div>
          </PagePanel>
        </div>
      )}
      {organizationId && (
        <LineImportDialog
          open={sheetOpen}
          organizationId={organizationId}
          onClose={() => setSheetOpen(false)}
          onImported={() => {
            setSheetOpen(false)
            navigate(peoplePaths.orgChart)
          }}
        />
      )}
    </PageShell>
  )
}
