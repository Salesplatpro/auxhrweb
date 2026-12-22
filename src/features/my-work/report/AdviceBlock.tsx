import React, { useState } from 'react'

import { Button } from '@/components/ui'
import { Pill } from '@/components/ui/Pill'
import { StaffReport as StaffReportData } from '@/features/people/reportTypes'
import {
  answerMyAdvice,
  requestMyAdvice,
} from '@/features/people/services/peopleService'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './Report.module.scss'

type Answer = 'helpful' | 'dismissed'

/** PMS-58: AI tips for the week, each with where it came from. Only the person ever sees them. */
export const AdviceBlock: React.FC<{
  staffId: string
  report: StaffReportData
  onChanged: () => void
}> = ({ staffId, report, onChanged }) => {
  const [isLoading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [answering, setAnswering] = useState<number | null>(null)

  const ask = async () => {
    setLoading(true)
    setFailed(false)
    try {
      await requestMyAdvice(staffId, report.id)
      onChanged()
    } catch (error) {
      setFailed(true)
      notify(
        'error',
        getErrorMessage(error, 'Could not get advice. Please try again.'),
      )
    } finally {
      setLoading(false)
    }
  }

  const answer = async (index: number, state: Answer) => {
    setAnswering(index)
    try {
      await answerMyAdvice(staffId, report.id, index, state)
      onChanged()
    } catch (error) {
      notify(
        'error',
        getErrorMessage(error, 'Could not save your answer. Please try again.'),
      )
    } finally {
      setAnswering(null)
    }
  }

  if (report.adviceItems && !isLoading) {
    return (
      <section className={styles.advice} aria-label="Advice for your week">
        <header>
          <h3>Advice for your week</h3>
          <Pill tone="warning" size="sm">
            Written by AI
          </Pill>
        </header>
        {report.adviceItems.length === 0 && (
          <p className={styles.muted}>
            You dismissed all of this week&apos;s advice.
          </p>
        )}
        <ol className={styles.adviceList}>
          {report.adviceItems.map((item) => (
            <li key={item.index}>
              <p>{item.tip}</p>
              <span className={styles.muted}>{item.source}</span>
              <div className={styles.row}>
                <Button
                  size="sm"
                  variant={item.helpful ? 'primary' : 'secondary'}
                  disabled={answering === item.index}
                  aria-pressed={item.helpful}
                  onClick={() => void answer(item.index, 'helpful')}>
                  Helpful
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={answering === item.index}
                  onClick={() => void answer(item.index, 'dismissed')}>
                  Dismiss
                </Button>
              </div>
            </li>
          ))}
        </ol>
        <p className={styles.muted}>AI can be wrong. Use what helps you.</p>
      </section>
    )
  }
  return (
    <div className={styles.row}>
      <Button variant="gradient" loading={isLoading} onClick={() => void ask()}>
        {isLoading ? 'Thinking' : 'Get advice'}
      </Button>
      <span className={styles.muted}>
        {failed
          ? 'We could not get advice. Your report was sent. Try again.'
          : 'Get 3 to 5 tips from AI on your week.'}
      </span>
    </div>
  )
}
