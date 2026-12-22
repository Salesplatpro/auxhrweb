import React, { useState } from 'react'
import useSWR from 'swr'

import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { downloadBlobResponse } from '@/utils/downloadBlob'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import {
  downloadFormerDocument,
  downloadPerformanceSummary,
  fetchFormerRecords,
  FORMER_RECORDS_KEY,
  FormerRecord,
} from './accountService'
import styles from './MyAccount.module.scss'

const run = async (
  request: () => ReturnType<typeof downloadFormerDocument>,
  fallbackName: string,
) => {
  try {
    const response = await request()
    downloadBlobResponse(
      response.data,
      response.headers['content-disposition'],
      fallbackName,
    )
  } catch (error) {
    notify('error', getErrorMessage(error, 'Could not download this file'))
  }
}

const Employment: React.FC<{ record: FormerRecord }> = ({ record }) => {
  const [pending, setPending] = useState<string | null>(null)
  const download = async (
    key: string,
    request: () => ReturnType<typeof downloadFormerDocument>,
    name: string,
  ) => {
    setPending(key)
    await run(request, name)
    setPending(null)
  }

  return (
    <div className={styles.stack}>
      <PagePanel
        title={`My employment at ${record.companyName}`}
        hint={`${record.jobTitle}, ${formatDateOnly(
          record.startDate,
        )} to ${formatDateOnly(record.endDate)}. You keep your AuxHR account.`}>
        <h3 className={styles.subhead}>What I can still do</h3>
        <ul className={styles.list}>
          <li className={styles.item}>
            <div>
              <strong>Download my signed documents</strong>
              <p className={styles.muted}>
                Offer letter, agreements and anything else I signed.
              </p>
            </div>
            {record.documents.length === 0 ? (
              <Pill tone="neutral" size="sm">
                None signed
              </Pill>
            ) : (
              <div className={styles.actions}>
                {record.documents.map((document) => (
                  <Button
                    key={document.id}
                    variant="outline"
                    size="sm"
                    loading={pending === document.id}
                    onClick={() =>
                      void download(
                        document.id,
                        () => downloadFormerDocument(document.id),
                        `${document.title}.pdf`,
                      )
                    }>
                    {document.title}
                  </Button>
                ))}
              </div>
            )}
          </li>
          <li className={styles.item}>
            <div>
              <strong>Download my performance summary</strong>
              <p className={styles.muted}>
                Reviews, goals and my development plan.
              </p>
            </div>
            {record.erased ? (
              <Pill tone="neutral" size="sm">
                Erased
              </Pill>
            ) : (
              <Button
                variant="outline"
                size="sm"
                loading={pending === 'summary'}
                onClick={() =>
                  void download(
                    'summary',
                    () => downloadPerformanceSummary(record.staffId),
                    'performance-summary.pdf',
                  )
                }>
                Download
              </Button>
            )}
          </li>
          <li className={styles.item}>
            <div>
              <strong>Keep my account for my next employer</strong>
              <p className={styles.muted}>
                Your profile stays yours. A new employer can add you with the
                same account.
              </p>
            </div>
            <Pill tone="neutral" size="sm">
              Optional
            </Pill>
          </li>
        </ul>
        <h3 className={styles.subhead}>What {record.companyName} keeps</h3>
        <ul className={styles.list}>
          <li className={styles.item}>
            <div>
              <strong>Your performance record</strong>
              <p className={styles.muted}>
                {record.erased
                  ? 'The company erased it after its retention period.'
                  : `Kept for ${
                      record.retentionMonths
                    } months after you left, until ${formatDateOnly(
                      record.keptUntil,
                    )}. After that it can be erased.`}
              </p>
            </div>
            <Pill tone="neutral" size="sm">
              {record.retentionMonths} months
            </Pill>
          </li>
          <li className={styles.item}>
            <div>
              <strong>Pay details</strong>
              <p className={styles.muted}>
                Visible only to HR at the company. They are not in your
                downloads.
              </p>
            </div>
            <Pill tone="neutral" size="sm">
              Private
            </Pill>
          </li>
        </ul>
      </PagePanel>
    </div>
  )
}

/** GAP-04: employments that ended, which the rest of My work no longer shows. */
export const FormerEmployment = () => {
  const { data, error } = useSWR(FORMER_RECORDS_KEY, fetchFormerRecords)
  return (
    <PageShell wide>
      <PageHero
        compact
        kicker="My work"
        title="Former employment"
        lead="Records from companies you have left."
      />
      {error ? (
        <EmptyState
          title="Couldn't load your former employment"
          description="Something went wrong on our side. Refresh the page to try again."
        />
      ) : !data ? (
        <Spinner />
      ) : data.length === 0 ? (
        <EmptyState
          title="No former employment"
          description="When an employment ends, its documents and performance summary stay here."
        />
      ) : (
        data.map((record) => (
          <Employment key={record.staffId} record={record} />
        ))
      )}
    </PageShell>
  )
}
