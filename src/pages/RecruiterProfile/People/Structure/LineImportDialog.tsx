import React, { useEffect, useRef, useState } from 'react'

import { Alert } from '@/components/feedback/Alert'
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { StatCard } from '@/components/layout/PagePanel'
import { Button } from '@/components/ui'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { useImportJob } from '@/features/people/hooks/useImportJob'
import {
  checkLines,
  lineImportJobKey,
  startLineImport,
} from '@/features/people/services/structureService'
import {
  LineImportResult,
  LineImportRow,
} from '@/features/people/structureTypes'
import { plural } from '@/features/people/utils/ladder'
import { toLineImportRows } from '@/features/people/utils/lineCsv'
import { parseCsv } from '@/features/people/utils/staffCsv'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './Structure.module.scss'

type Problem = LineImportResult['problems'][number]

const columns: ColumnDef<Problem>[] = [
  { key: 'row', header: 'Row', render: (problem) => problem.row },
  {
    key: 'person',
    header: 'Person',
    render: (problem) => problem.person || '—',
  },
  {
    key: 'problem',
    header: 'Problem',
    render: (problem) => (
      <span className={styles.problem}>{problem.problem}</span>
    ),
  },
]

/** PMS-31: check a spreadsheet of reporting lines first, then import the rows that are right. */
export const LineImportDialog: React.FC<{
  open: boolean
  organizationId: string
  onClose: () => void
  onImported: () => void
}> = ({ open, organizationId, onClose, onImported }) => {
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [rows, setRows] = useState<LineImportRow[]>([])
  const [preview, setPreview] = useState<LineImportResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [jobId, setJobId] = useState<string | null>(null)
  const { job, hasError: jobError } = useImportJob(
    jobId ? lineImportJobKey(organizationId, jobId) : null,
  )

  const reset = () => {
    setFile(null)
    setRows([])
    setPreview(null)
    setError(null)
    setJobId(null)
  }

  useEffect(() => {
    if (!jobId) return
    if (job?.status === 'done' && job.summary) {
      const { imported, toFix } = job.summary
      notify(
        'success',
        toFix.length > 0
          ? `${plural(imported, 'reporting line')} imported. ${plural(
              toFix.length,
              'row',
            )} need fixing.`
          : `${plural(imported, 'reporting line')} imported.`,
      )
      reset()
      onImported()
    } else if (jobError || job?.status === 'failed') {
      notify('error', 'The import could not finish, so nothing was saved.')
      setJobId(null)
    }
  }, [job, jobError, jobId])

  const close = () => {
    reset()
    onClose()
  }

  const read = async (chosen: File) => {
    reset()
    setFile(chosen)
    const parsed = toLineImportRows(parseCsv(await chosen.text()))
    if ('problem' in parsed) {
      setError(parsed.problem)
      return
    }
    setRows(parsed.rows)
    setBusy(true)
    try {
      setPreview(await checkLines(organizationId, parsed.rows))
    } catch (err) {
      setError(getErrorMessage(err, 'We could not check this file.'))
    } finally {
      setBusy(false)
    }
  }

  const commit = async () => {
    setBusy(true)
    try {
      setJobId((await startLineImport(organizationId, rows)).id)
    } catch (err) {
      notify('error', getErrorMessage(err, 'We could not import the rows.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <ConfirmDialog
      open={open}
      title="Import reporting lines"
      description="Upload a spreadsheet with one row for each person and their manager."
      confirmLabel={`Import ${plural(preview?.ready ?? 0, 'row')}`}
      confirmDisabled={!preview || preview.ready === 0}
      isConfirming={(busy && !!preview) || !!jobId}
      onCancel={close}
      onConfirm={() => void commit()}>
      <input
        ref={input}
        type="file"
        accept=".csv,text/csv"
        className={styles.hiddenInput}
        aria-label="Choose a spreadsheet"
        onChange={(event) => {
          const chosen = event.target.files?.[0]
          event.target.value = ''
          if (chosen) void read(chosen)
        }}
      />
      <div className={styles.fileBox}>
        {file ? (
          <div className={styles.fileRow}>
            <div>
              <span className={styles.strong}>{file.name}</span>
              {rows.length > 0 && (
                <span className={styles.muted}>
                  {plural(rows.length, 'row')} read
                </span>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => input.current?.click()}>
              Replace file
            </Button>
          </div>
        ) : (
          <Button variant="outline" onClick={() => input.current?.click()}>
            Choose a CSV file
          </Button>
        )}
      </div>
      {error && <Alert variant="error">{error}</Alert>}
      {preview && (
        <>
          <div className={styles.stats}>
            <StatCard
              value={<span className={styles.good}>{preview.ready}</span>}
              label="Ready to import"
              caption="Will create or update lines"
            />
            <StatCard
              value={
                <span className={styles.bad}>{preview.problems.length}</span>
              }
              label="Need correction"
              caption="Listed below"
            />
          </div>
          {preview.problems.length > 0 && (
            <DataTable
              ariaLabel="Rows that need correction"
              columns={columns}
              data={preview.problems}
              getRowKey={(problem) => problem.row}
            />
          )}
        </>
      )}
    </ConfirmDialog>
  )
}
