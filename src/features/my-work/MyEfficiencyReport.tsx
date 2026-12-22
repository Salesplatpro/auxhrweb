import React, { useState } from 'react'
import useSWR, { useSWRConfig } from 'swr'

import { TextArea } from '@/components/forms/TextArea'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button } from '@/components/ui'
import { Pill } from '@/components/ui/Pill'
import {
  EfficiencyInputs,
  SuggestedPill,
} from '@/features/people/components/performance/EfficiencyReportParts'
import {
  fetchMyReport,
  myReportKey,
  replyToReport,
} from '@/features/people/services/efficiencyReportService'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './MyWork.module.scss'

const MAX_REPLY = 2000

/** GAP-17: a report only appears once the manager has shared it. */
export const MyEfficiencyReport: React.FC<{ staffId: string }> = ({
  staffId,
}) => {
  const key = myReportKey(staffId)
  const { mutate } = useSWRConfig()
  const { data: report } = useSWR(key, fetchMyReport, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    shouldRetryOnError: false,
  })
  const [reply, setReply] = useState('')
  const [isSending, setSending] = useState(false)

  if (!report) return null
  const reviewer = report.reviewedByName

  const send = async () => {
    setSending(true)
    try {
      await replyToReport(staffId, reply.trim())
      await mutate(key)
      setReply('')
      notify('success', `Your reply was sent to ${reviewer}.`)
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not send your reply.'))
    } finally {
      setSending(false)
    }
  }

  return (
    <PagePanel
      title="My efficiency report"
      hint={`Reviewed by ${reviewer} on ${formatDateOnly(report.reviewedAt)}`}>
      <div className={styles.stack}>
        <EfficiencyInputs snapshot={report.snapshot} />
        <h4>Recommendations</h4>
        {report.recommendations.length === 0 ? (
          <p className={styles.muted}>No recommendations this time.</p>
        ) : (
          <ul className={styles.list}>
            {report.recommendations.map((item, index) => (
              <li key={index}>
                {item.suggested && <SuggestedPill />} {item.text}
              </li>
            ))}
          </ul>
        )}
        {report.reply && (
          <p>
            <Pill tone="neutral" size="sm">
              Your reply
            </Pill>{' '}
            {report.reply}
          </p>
        )}
        <TextArea
          title={`Reply to ${reviewer}`}
          name="efficiencyReply"
          value={reply}
          maxLength={MAX_REPLY}
          placeholder="Write a reply"
          onChange={(event) => setReply(event.target.value)}
        />
        <div>
          <Button
            size="sm"
            loading={isSending}
            disabled={!reply.trim()}
            onClick={() => void send()}>
            Send reply
          </Button>
        </div>
      </div>
    </PagePanel>
  )
}
