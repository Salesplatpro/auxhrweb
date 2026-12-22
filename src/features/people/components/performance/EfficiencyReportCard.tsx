import React, { useState } from 'react'
import useSWR, { useSWRConfig } from 'swr'

import { TextArea } from '@/components/forms/TextArea'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button } from '@/components/ui/Button'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import { EfficiencyRecommendation } from '../../efficiencyReportTypes'
import {
  fetchManagerReport,
  managerReportKey,
  saveManagerReport,
} from '../../services/efficiencyReportService'
import { formatDateOnly } from '../../utils/formatDate'
import { EfficiencyInputs, SuggestedPill } from './EfficiencyReportParts'
import styles from './Performance.module.scss'

const MAX_RECOMMENDATIONS = 6
const MAX_LENGTH = 600

/** GAP-16: the manager's review. Only the manager sees it until they share it. */
export const EfficiencyReportCard: React.FC<{
  base: string
  firstName: string
}> = ({ base, firstName }) => {
  const key = managerReportKey(base)
  const { mutate } = useSWRConfig()
  const { data, isLoading } = useSWR(key, fetchManagerReport, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    shouldRetryOnError: false,
  })
  const [draft, setDraft] = useState<EfficiencyRecommendation[] | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  if (isLoading) return <Spinner />
  if (!data) return null

  const saved = data.report?.recommendations ?? []
  const items =
    draft ??
    (saved.length > 0
      ? saved
      : data.suggestions.map((text) => ({ text, suggested: true })))

  const change = (index: number, text: string) =>
    setDraft(
      items.map((item, position) =>
        position === index ? { text, suggested: false } : item,
      ),
    )

  const save = async (share: boolean) => {
    setIsSaving(true)
    try {
      const report = await saveManagerReport(base, {
        recommendations: items.filter((item) => item.text.trim()),
        share,
        version: data.report?.version ?? null,
      })
      await mutate(key, { ...data, report, snapshot: report.snapshot }, false)
      setDraft(null)
      notify(
        'success',
        share ? `Shared with ${firstName}.` : 'Saved. Only you can see it.',
      )
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not save this report.'))
      await mutate(key)
    } finally {
      setIsSaving(false)
    }
  }

  const status = data.report?.status

  return (
    <PagePanel
      title={`Efficiency report, ${firstName}`}
      hint={
        status === 'shared'
          ? `Shared with ${firstName}${
              data.report?.sharedAt
                ? ` on ${formatDateOnly(data.report.sharedAt)}`
                : ''
            }`
          : `Only you see this until you share it with ${firstName}.`
      }>
      <div className={styles.stack}>
        <EfficiencyInputs snapshot={data.snapshot} />
        <h4>Recommendations</h4>
        {items.length === 0 && (
          <p className={styles.muted}>No recommendations yet.</p>
        )}
        {items.map((item, index) => (
          <div key={index} className={styles.stack}>
            {item.suggested && <SuggestedPill />}
            <TextArea
              title={`Recommendation ${index + 1}`}
              name={`recommendation${index}`}
              value={item.text}
              maxLength={MAX_LENGTH}
              onChange={(event) => change(index, event.target.value)}
            />
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                setDraft(items.filter((_, position) => position !== index))
              }>
              Remove
            </Button>
          </div>
        ))}
        {items.length < MAX_RECOMMENDATIONS && (
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              setDraft([...items, { text: '', suggested: false }])
            }>
            Add a recommendation
          </Button>
        )}
        {data.report?.reply && (
          <p className={styles.body}>
            <Pill tone="neutral" size="sm">
              Reply from {firstName}
            </Pill>{' '}
            {data.report.reply}
          </p>
        )}
        <div className={styles.actions}>
          <Button
            variant="outline"
            disabled={isSaving}
            onClick={() => void save(false)}>
            Keep it private
          </Button>
          <Button loading={isSaving} onClick={() => void save(true)}>
            Share with {firstName}
          </Button>
        </div>
      </div>
    </PagePanel>
  )
}
