import React, { useRef, useState } from 'react'
import { LuUpload } from 'react-icons/lu'
import { useNavigate } from 'react-router-dom'

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button } from '@/components/ui'
import { ColumnDef, DataTable, TableActions } from '@/components/ui/DataTable'
import { Spinner } from '@/components/ui/Spinner'
import { CompanyDocument } from '@/features/people/companyPriorityTypes'
import {
  shareCompanyPriorities,
  useCompanyDocuments,
} from '@/features/people/hooks/useCompanyPriorities'
import { peoplePaths } from '@/features/people/paths'
import {
  removeCompanyDocument,
  uploadCompanyDocument,
} from '@/features/people/services/companyPriorityService'
import {
  COMPANY_DOCUMENT_ACCEPT,
  companyDocumentProblem,
  DOCUMENT_TYPE_LABELS,
} from '@/features/people/utils/companyDocuments'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './CompanyDocumentsCard.module.scss'

export const CompanyDocumentsCard = ({
  organizationId,
}: {
  organizationId: string
}) => {
  const navigate = useNavigate()
  const { documents, canManage, isLoading, hasError } =
    useCompanyDocuments(organizationId)
  const inputRef = useRef<HTMLInputElement>(null)
  const [reading, setReading] = useState<string | null>(null)
  const [toRemove, setToRemove] = useState<CompanyDocument | null>(null)
  const [removing, setRemoving] = useState(false)

  if (hasError) return null

  const upload = async (file: File | undefined) => {
    if (!file) return
    const problem = companyDocumentProblem(file)
    if (problem) {
      notify('error', problem)
      return
    }
    setReading(file.name)
    try {
      const state = await uploadCompanyDocument(organizationId, file)
      await shareCompanyPriorities(organizationId, state)
      notify(
        'success',
        `${file.name} was read. Review the priorities it found.`,
      )
    } catch (err) {
      notify('error', getErrorMessage(err, 'We could not read this document.'))
    } finally {
      setReading(null)
    }
  }

  const remove = async () => {
    if (!toRemove) return
    setRemoving(true)
    try {
      const state = await removeCompanyDocument(organizationId, toRemove.id)
      await shareCompanyPriorities(organizationId, state)
      setToRemove(null)
    } catch (err) {
      notify(
        'error',
        getErrorMessage(err, 'We could not remove this document.'),
      )
    } finally {
      setRemoving(false)
    }
  }

  const columns: ColumnDef<CompanyDocument>[] = [
    {
      key: 'document',
      header: 'Document',
      render: (document) => (
        <span className={styles.name}>{document.fileName}</span>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (document) => DOCUMENT_TYPE_LABELS[document.documentType],
    },
    {
      key: 'addedBy',
      header: 'Added by',
      render: (document) => document.addedByName,
    },
    {
      key: 'addedOn',
      header: 'Added on',
      render: (document) => formatDateOnly(document.createdAt),
    },
    ...(canManage
      ? [
          {
            key: 'actions',
            header: '',
            render: (document: CompanyDocument) => (
              <TableActions>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setToRemove(document)}>
                  Remove
                </Button>
              </TableActions>
            ),
          },
        ]
      : []),
  ]

  return (
    <PagePanel
      title="Company profile documents"
      hint="AuxHR reads these to propose your company priorities."
      flush
      action={
        canManage ? (
          <Button
            variant="outline"
            size="sm"
            disabled={!!reading}
            onClick={() => inputRef.current?.click()}>
            <LuUpload aria-hidden />
            Upload document
          </Button>
        ) : undefined
      }>
      <input
        ref={inputRef}
        type="file"
        hidden
        accept={COMPANY_DOCUMENT_ACCEPT}
        aria-label="Upload a company profile document"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          void upload(file)
        }}
      />
      {reading && (
        <div className={styles.reading}>
          <Spinner />
          <span className={styles.muted}>
            AuxHR is reading {reading}. This takes about a minute.
          </span>
        </div>
      )}
      <DataTable
        variant="plain"
        allowOverflow
        columns={columns}
        data={documents}
        isLoading={isLoading}
        getRowKey={(document) => document.id}
        ariaLabel="Company profile documents"
        emptyState={
          <p className={styles.muted}>
            No documents yet. Upload your company profile, pitch deck, annual
            report or vision and mission.
          </p>
        }
      />
      <div className={styles.footer}>
        <span className={styles.muted}>
          Only HR and executives can add or remove documents.
        </span>
        {canManage && (
          <Button
            variant="outline"
            size="sm"
            disabled={documents.length === 0}
            onClick={() => navigate(peoplePaths.companyPriorities)}>
            Review proposed priorities
          </Button>
        )}
      </div>
      <ConfirmDialog
        open={!!toRemove}
        title={`Remove ${toRemove?.fileName ?? 'this document'}?`}
        description="Priorities from it that nobody has confirmed are removed too. Confirmed priorities stay."
        confirmLabel="Remove"
        variant="danger"
        isConfirming={removing}
        onConfirm={() => void remove()}
        onCancel={() => setToRemove(null)}
      />
    </PagePanel>
  )
}
