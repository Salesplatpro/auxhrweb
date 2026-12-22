import React, { useState } from 'react'
import useSWR from 'swr'

import { PagePanel } from '@/components/layout/PagePanel'
import { Button, EmptyState } from '@/components/ui'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Spinner } from '@/components/ui/Spinner'
import { downloadMySignedDocument } from '@/features/people/services/peopleService'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { downloadBlobResponse } from '@/utils/downloadBlob'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import {
  fetchMyAccount,
  MyAccount as View,
  myAccountKey,
  NotarizedState,
} from './accountService'

const NOTARIZED_LABELS: Record<NotarizedState, string> = {
  not_needed: 'Not needed',
  to_notarize: 'Waiting for a notary',
  notarized: 'Notarized',
}

const dateOf = (value: string | null) =>
  value ? formatDateOnly(value.slice(0, 10)) : ''

/** GAP-03: the person's own record at this company, with each table opening the full detail. */
export const MyAccount: React.FC<{
  staffId: string
  companyName: string
  onOpenTab: (tab: string) => void
}> = ({ staffId, companyName, onOpenTab }) => {
  const { data, error } = useSWR(myAccountKey(staffId), () =>
    fetchMyAccount(staffId),
  )
  const [pendingId, setPendingId] = useState<string | null>(null)

  if (error) {
    return (
      <EmptyState
        title="Couldn't load your account"
        description="Something went wrong on our side. Refresh the page to try again."
      />
    )
  }
  if (!data) return <Spinner />

  const download = async (document: View['documents'][number]) => {
    setPendingId(document.id)
    try {
      const response = await downloadMySignedDocument(document.id)
      downloadBlobResponse(
        response.data,
        response.headers['content-disposition'],
        `${document.title}.pdf`,
      )
    } catch (downloadError) {
      notify(
        'error',
        getErrorMessage(downloadError, 'Could not download this document'),
      )
    } finally {
      setPendingId(null)
    }
  }

  const documentColumns: ColumnDef<View['documents'][number]>[] = [
    { key: 'title', header: 'Document', render: (row) => row.title },
    { key: 'signed', header: 'Signed', render: (row) => dateOf(row.signedAt) },
    {
      key: 'notarized',
      header: 'Notarized',
      render: (row) => NOTARIZED_LABELS[row.notarized],
    },
    {
      key: 'view',
      header: '',
      align: 'right',
      render: (row) => (
        <Button
          variant="outline"
          size="sm"
          loading={pendingId === row.id}
          onClick={() => void download(row)}>
          View
        </Button>
      ),
    },
  ]

  const payColumns: ColumnDef<View['pay'][number]>[] = [
    { key: 'label', header: 'Package', render: (row) => row.label },
    {
      key: 'starts',
      header: 'Started',
      render: (row) => formatDateOnly(row.startsOn),
    },
    {
      key: 'by',
      header: 'Changed by',
      render: (row) => row.createdByName ?? 'Not recorded',
    },
    {
      key: 'view',
      header: '',
      align: 'right',
      render: () => (
        <Button variant="outline" size="sm" onClick={() => onOpenTab('pay')}>
          View
        </Button>
      ),
    },
  ]

  const reviewColumns: ColumnDef<View['performance'][number]>[] = [
    { key: 'period', header: 'Period', render: (row) => row.cycleName },
    {
      key: 'result',
      header: 'Result',
      render: (row) => row.ratingName ?? 'No overall rating',
    },
    { key: 'by', header: 'Reviewed by', render: (row) => row.reviewerName },
    {
      key: 'view',
      header: '',
      align: 'right',
      render: () => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => onOpenTab('overview')}>
          View
        </Button>
      ),
    },
  ]

  const table = <T,>(
    columns: ColumnDef<T>[],
    rows: T[],
    label: string,
    getKey: (row: T) => string,
    empty: string,
  ) => (
    <DataTable
      columns={columns}
      data={rows}
      getRowKey={getKey}
      ariaLabel={label}
      showRowNumber={false}
      variant="plain"
      stackOnMobile
      emptyState={empty}
    />
  )

  return (
    <>
      <PagePanel
        title="Documents I signed"
        hint={`Offer letter and agreements with ${companyName}.`}>
        {table(
          documentColumns,
          data.documents,
          'Documents I signed',
          (row) => row.id,
          'No signed documents yet.',
        )}
      </PagePanel>
      <PagePanel
        title="Pay history"
        hint="Each package I have had, with who set it.">
        {table(
          payColumns,
          data.pay,
          'Pay history',
          (row) => row.id,
          'No pay package yet.',
        )}
      </PagePanel>
      <PagePanel title="Performance history" hint="Reviews my manager sent.">
        {table(
          reviewColumns,
          data.performance,
          'Performance history',
          (row) => row.id,
          'No reviews yet.',
        )}
      </PagePanel>
    </>
  )
}
