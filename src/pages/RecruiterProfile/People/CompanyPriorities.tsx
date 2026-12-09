import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { Alert } from '@/components/feedback/Alert'
import { CheckBox } from '@/components/forms/CheckBox'
import { TextInput } from '@/components/forms/TextInput'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { Dropzone } from '@/components/ui/Dropzone/Dropzone'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import { StepRail } from '@/components/ui/StepRail'
import {
  CompanyPrioritiesState,
  PriorityDraft,
} from '@/features/people/companyPriorityTypes'
import {
  shareCompanyPriorities,
  useCompanyPriorities,
} from '@/features/people/hooks/useCompanyPriorities'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { peoplePaths } from '@/features/people/paths'
import {
  saveCompanyPriorities,
  uploadCompanyDocument,
} from '@/features/people/services/companyPriorityService'
import {
  COMPANY_DOCUMENT_ACCEPT,
  companyDocumentProblem,
  documentBadge,
  prioritySource,
} from '@/features/people/utils/companyDocuments'
import { plural } from '@/features/people/utils/ladder'
import { formatFileSize } from '@/utils/formatFileSize'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './CompanyPriorities.module.scss'

const MAX_PRIORITY_LENGTH = 300

const STEPS = [
  { title: 'Upload documents', description: '' },
  { title: 'Confirm priorities', description: '' },
]

interface Row extends PriorityDraft {
  key: string
  source: string
}

const toRows = (state: CompanyPrioritiesState): Row[] =>
  state.priorities.map((priority) => ({
    key: priority.id,
    id: priority.id,
    title: priority.title,
    included: priority.included,
    source: prioritySource(priority),
  }))

export const CompanyPriorities = () => {
  const navigate = useNavigate()
  const { organizationId } = usePeopleAccess()
  const { state, isLoading, hasError, mutate } =
    useCompanyPriorities(organizationId)
  const [rows, setRows] = useState<Row[]>([])
  const [dirty, setDirty] = useState(false)
  const [editing, setEditing] = useState<{ key: string; text: string } | null>(
    null,
  )
  const [busy, setBusy] = useState<'draft' | 'confirm' | 'upload' | null>(null)
  const [reading, setReading] = useState<string | null>(null)
  const newRows = useRef(0)

  useEffect(() => {
    if (state) {
      setRows(toRows(state))
      setDirty(false)
      setEditing(null)
    }
  }, [state])

  const change = (key: string, patch: Partial<Row>) => {
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    )
    setDirty(true)
  }

  const finishEdit = () => {
    if (!editing) return
    const text = editing.text.trim()
    if (!text) {
      setRows((current) =>
        current.filter((row) => row.key !== editing.key || row.id !== null),
      )
    } else {
      change(editing.key, { title: text.slice(0, MAX_PRIORITY_LENGTH) })
    }
    setEditing(null)
  }

  const cancelEdit = () => {
    if (!editing) return
    setRows((current) =>
      current.filter(
        (row) => row.key !== editing.key || row.id !== null || row.title,
      ),
    )
    setEditing(null)
  }

  const addPriority = () => {
    newRows.current += 1
    const key = `new-${newRows.current}`
    setRows((current) => [
      ...current,
      { key, id: null, title: '', included: true, source: 'Added by you' },
    ])
    setEditing({ key, text: '' })
    setDirty(true)
  }

  const payload = () =>
    rows
      .filter((row) => row.title.trim())
      .map(({ id, title, included }) => ({ id, title, included }))

  const save = async (confirm: boolean): Promise<boolean> => {
    if (!organizationId || !state) return false
    setBusy(confirm ? 'confirm' : 'draft')
    try {
      const next = await saveCompanyPriorities(organizationId, {
        version: state.version,
        confirm,
        priorities: payload(),
      })
      await shareCompanyPriorities(organizationId, next)
      const used = next.priorities.filter(
        (priority) => priority.status === 'confirmed',
      ).length
      notify(
        'success',
        confirm
          ? `${plural(used, 'priority', 'priorities')} confirmed.`
          : 'Draft saved.',
      )
      return true
    } catch (err) {
      notify('error', getErrorMessage(err, 'We could not save the priorities.'))
      return false
    } finally {
      setBusy(null)
    }
  }

  const upload = async (file: File | undefined) => {
    if (!file || !organizationId) return
    const problem = companyDocumentProblem(file)
    if (problem) {
      notify('error', problem)
      return
    }
    if (dirty && !(await save(false))) return
    setBusy('upload')
    setReading(file.name)
    try {
      const next = await uploadCompanyDocument(organizationId, file)
      await shareCompanyPriorities(organizationId, next)
    } catch (err) {
      notify('error', getErrorMessage(err, 'We could not read this document.'))
    } finally {
      setBusy(null)
      setReading(null)
    }
  }

  const filled = rows.filter((row) => row.title.trim())
  const used = filled.filter((row) => row.included).length
  const hasDocuments = (state?.documents.length ?? 0) > 0

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Company profile', to: peoplePaths.companyProfile },
          { label: 'Priorities' },
        ]}
      />
      <PageHero
        compact
        title="Confirm your company priorities"
        lead="AuxHR read the documents you uploaded and found these priorities. Only the priorities you confirm can be used for company goals."
        actions={
          <Button
            variant="outline"
            loading={busy === 'draft'}
            disabled={!state || busy !== null || !!editing}
            onClick={() => void save(false)}>
            Save draft
          </Button>
        }
      />
      <StepRail
        label="Company profile steps"
        steps={STEPS}
        current={hasDocuments ? 1 : 0}
      />
      {isLoading ? (
        <Spinner />
      ) : hasError || !state ? (
        <EmptyState
          title="We could not load the priorities"
          description="Check your connection and try again."
          action={<Button onClick={() => void mutate()}>Try again</Button>}
        />
      ) : (
        <div className={styles.layout}>
          <PagePanel
            title="Documents"
            hint={`${plural(state.documents.length, 'file')} read`}>
            <ul className={styles.files}>
              {state.documents.map((document) => (
                <li key={document.id} className={styles.file}>
                  <span className={styles.badge}>
                    {documentBadge(document.fileName)}
                  </span>
                  <span className={styles.fileText}>
                    <span className={styles.strong}>{document.fileName}</span>
                    <span className={styles.muted}>
                      {formatFileSize(document.fileSize)}
                    </span>
                  </span>
                  <Pill tone="success" size="sm">
                    Read
                  </Pill>
                </li>
              ))}
            </ul>
            <Dropzone
              files={[]}
              accept={COMPANY_DOCUMENT_ACCEPT}
              maxFiles={1}
              disabled={busy !== null}
              label="Drop more files here, or browse"
              hint="PDF, Word or Excel, up to 20 MB"
              onAdd={(added) => void upload(added[0])}
              onRemove={() => undefined}
            />
            {reading && (
              <div className={styles.reading}>
                <Spinner />
                <span className={styles.muted}>
                  AuxHR is reading {reading}. This takes about a minute.
                </span>
              </div>
            )}
          </PagePanel>
          <PagePanel
            title="Priorities AuxHR found"
            hint={`${plural(
              filled.length,
              'priority',
              'priorities',
            )}, each linked to the document it came from.`}
            action={
              <Pill tone="violet" size="sm">
                AI-generated
              </Pill>
            }>
            <Alert variant="info">
              Untick a priority to leave it out. Edit any wording that is not
              quite right before you confirm.
            </Alert>
            {rows.length === 0 && (
              <p className={styles.empty}>
                {hasDocuments
                  ? 'AuxHR found no priorities in these documents. Add your own below.'
                  : 'Upload your company profile, strategy or plans and AuxHR will find your priorities.'}
              </p>
            )}
            <ul className={styles.priorities}>
              {rows.map((row) =>
                editing?.key === row.key ? (
                  <li key={row.key} className={styles.priority}>
                    <div className={styles.editor}>
                      <TextInput
                        title="Priority"
                        label="Priority"
                        name={`priority-${row.key}`}
                        value={editing.text}
                        maxLength={MAX_PRIORITY_LENGTH}
                        placeholder="Write the priority as one sentence"
                        onChange={(event) =>
                          setEditing({ key: row.key, text: event.target.value })
                        }
                      />
                      <div className={styles.editActions}>
                        <Button variant="ghost" size="sm" onClick={cancelEdit}>
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          disabled={!editing.text.trim()}
                          onClick={finishEdit}>
                          Done
                        </Button>
                      </div>
                    </div>
                  </li>
                ) : (
                  <li key={row.key} className={styles.priority}>
                    <div className={styles.check}>
                      <CheckBox
                        name={`include-${row.key}`}
                        label={row.title}
                        checked={row.included}
                        onChange={(event) =>
                          change(row.key, { included: event.target.checked })
                        }
                      />
                      <span className={styles.source}>{row.source}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={!!editing}
                      onClick={() =>
                        setEditing({ key: row.key, text: row.title })
                      }>
                      Edit
                    </Button>
                  </li>
                ),
              )}
            </ul>
            <Button
              variant="ghost"
              size="sm"
              disabled={!!editing}
              onClick={addPriority}>
              + Add a priority
            </Button>
            <div className={styles.footer}>
              <span className={styles.muted}>
                {used} of {filled.length} priorities will be used for company
                goals.
              </span>
              <div className={styles.actions}>
                <Button
                  variant="outline"
                  disabled={busy !== null}
                  onClick={() => navigate(-1)}>
                  Back
                </Button>
                <Button
                  variant="ink"
                  pill
                  loading={busy === 'confirm'}
                  disabled={busy !== null || !!editing || used === 0}
                  onClick={() => void save(true)}>
                  Confirm priorities
                </Button>
              </div>
            </div>
          </PagePanel>
        </div>
      )}
    </PageShell>
  )
}
