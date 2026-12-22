import React, { useState } from 'react'

import { Alert } from '@/components/feedback/Alert'
import { TextArea } from '@/components/forms/TextArea/TextArea'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button, EmptyState } from '@/components/ui'
import { SegmentedControl } from '@/components/ui/SegmentedControl/SegmentedControl'
import { Spinner } from '@/components/ui/Spinner'
import { useFeedbackForm } from '@/features/people/hooks/useReviews'
import { LineResult } from '@/features/people/onboardingTypes'
import { FeedbackForm, FeedbackInput } from '@/features/people/reviewTypes'
import {
  saveFeedbackDraft,
  sendFeedback,
} from '@/features/people/services/reviewService'
import { FeedbackScores } from '@/features/people/types'
import {
  RESULT,
  RESULT_OPTIONS,
} from '@/features/people/utils/onboardingLabels'
import { formatTimeAgo } from '@/utils/calculateDaysFromCreation'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './Reviews.module.scss'

const MAX_TEXT = 2000
const SCORES = ['1', '2', '3', '4', '5'].map((value) => ({
  value,
  label: value,
}))

const monthLabel = (month: string, style: 'long' | 'short' = 'long') =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-GB', {
    month: style,
    year: style === 'long' ? 'numeric' : undefined,
    timeZone: 'UTC',
  })

const emptyInput = (form: FeedbackForm): FeedbackInput => {
  const input = form.draft?.content ?? {
    scores: { quality: null, teamwork: null, ownership: null },
    wentWell: '',
    toImprove: '',
  }
  const outcomes = form.outcomes ?? []
  if (outcomes.length === 0) return input
  return {
    ...input,
    outcomeResults: outcomes.map((outcome) => ({
      outcomeId: outcome.outcomeId,
      result:
        input.outcomeResults?.find(
          (item) => item.outcomeId === outcome.outcomeId,
        )?.result ?? null,
    })),
  }
}

const Trend: React.FC<{ trend: FeedbackForm['trend'] }> = ({ trend }) => {
  if (trend.length === 0) {
    return (
      <PagePanel title="Last 6 months">
        <p className={styles.muted}>No feedback sent yet.</p>
      </PagePanel>
    )
  }
  const average =
    Math.round(
      (trend.reduce((sum, item) => sum + item.average, 0) / trend.length) * 10,
    ) / 10
  const first = trend[0]!
  const last = trend[trend.length - 1]!
  const change = Math.round((last.average - first.average) * 10) / 10
  return (
    <PagePanel title="Last 6 months">
      <div className={styles.stack}>
        <div>
          <span className={styles.muted}>Average score</span>
          <p className={styles.big}>{average.toFixed(1)}</p>
        </div>
        <ul className={styles.trend}>
          {trend.map((item) => (
            <li key={item.month}>
              <span className={styles.muted}>
                {monthLabel(item.month, 'short')}
              </span>
              <strong>{item.average.toFixed(1)}</strong>
            </li>
          ))}
        </ul>
        {trend.length > 1 && (
          <p className={styles.muted}>
            {change === 0
              ? `No change since ${monthLabel(first.month, 'short')}.`
              : `${change > 0 ? 'Up' : 'Down'} ${Math.abs(change).toFixed(
                  1,
                )} since ${monthLabel(first.month, 'short')}.`}
          </p>
        )}
      </div>
    </PagePanel>
  )
}

const Editor: React.FC<{
  base: string
  firstName: string
  form: FeedbackForm
  onSent: () => void
}> = ({ base, firstName, form, onSent }) => {
  const [input, setInput] = useState<FeedbackInput>(emptyInput(form))
  const [savedAt, setSavedAt] = useState<string | null>(
    form.draft?.savedAt ?? null,
  )
  const [pending, setPending] = useState<'draft' | 'send' | null>(null)
  const ready =
    form.questions.every((question) => input.scores[question.key]) &&
    (!!input.wentWell.trim() || !!input.toImprove.trim())

  const setScore = (key: keyof FeedbackScores, value: string | undefined) =>
    setInput({
      ...input,
      scores: { ...input.scores, [key]: value ? Number(value) : null },
    })

  const run = async (kind: 'draft' | 'send') => {
    setPending(kind)
    try {
      if (kind === 'draft') {
        setSavedAt((await saveFeedbackDraft(base, form.month, input)).savedAt)
      } else {
        await sendFeedback(base, form.month, input)
        notify('success', `Feedback sent to ${firstName}.`)
        onSent()
      }
    } catch (error) {
      notify(
        'error',
        getErrorMessage(
          error,
          kind === 'draft'
            ? 'We could not save the draft.'
            : 'We could not send the feedback.',
        ),
      )
    } finally {
      setPending(null)
    }
  }

  return (
    <PagePanel
      title={`How did ${firstName} do this month?`}
      hint={`${form.questions.length} ${
        form.questions.length === 1 ? 'question' : 'questions'
      }, scored 1 to 5.`}>
      <div className={styles.stack}>
        {form.questions.map((question) => (
          <SegmentedControl
            key={question.key}
            label={question.label}
            options={SCORES}
            value={
              input.scores[question.key]
                ? [String(input.scores[question.key])]
                : []
            }
            onChange={([value]) => setScore(question.key, value)}
          />
        ))}
        {(form.outcomes ?? []).length > 0 && (
          <div className={styles.stack}>
            <strong>Outcomes for this period</strong>
            {form.outcomes!.map((outcome) => {
              const result = input.outcomeResults?.find(
                (item) => item.outcomeId === outcome.outcomeId,
              )?.result
              return (
                <div key={outcome.outcomeId} className={styles.stack}>
                  <span className={styles.muted}>{outcome.title}</span>
                  <SegmentedControl
                    label={outcome.title}
                    options={RESULT_OPTIONS}
                    value={result ? [result] : []}
                    onChange={([value]) =>
                      setInput({
                        ...input,
                        outcomeResults: (input.outcomeResults ?? []).map(
                          (item) =>
                            item.outcomeId === outcome.outcomeId
                              ? {
                                  ...item,
                                  result: (value as LineResult) ?? null,
                                }
                              : item,
                        ),
                      })
                    }
                  />
                </div>
              )
            })}
          </div>
        )}
        <TextArea
          title="What went well"
          name="wentWell"
          rows={3}
          maxLength={MAX_TEXT}
          value={input.wentWell}
          onChange={(event) =>
            setInput({ ...input, wentWell: event.target.value })
          }
        />
        <TextArea
          title="What to improve next month"
          name="toImprove"
          rows={3}
          maxLength={MAX_TEXT}
          value={input.toImprove}
          onChange={(event) =>
            setInput({ ...input, toImprove: event.target.value })
          }
        />
        <p className={styles.muted}>
          {firstName} sees this feedback after you send it. You cannot change it
          after that.
        </p>
        <div className={styles.actions}>
          {savedAt && (
            <span className={styles.muted}>
              Draft saved {formatTimeAgo(savedAt)}
            </span>
          )}
          <Button
            variant="outline"
            loading={pending === 'draft'}
            onClick={() => void run('draft')}>
            Save draft
          </Button>
          <Button
            loading={pending === 'send'}
            disabled={!ready}
            onClick={() => void run('send')}>
            Send feedback
          </Button>
        </div>
      </div>
    </PagePanel>
  )
}

const SentFeedback: React.FC<{ form: FeedbackForm }> = ({ form }) => {
  const entry = form.entry!
  return (
    <PagePanel
      title="Feedback sent"
      hint={`Sent by ${entry.byName}. It can no longer be changed.`}>
      <dl className={styles.facts}>
        {entry.scores ? (
          form.questions.map((question) => (
            <div key={question.key}>
              <dt>{question.label}</dt>
              <dd>{entry.scores![question.key]} out of 5</dd>
            </div>
          ))
        ) : (
          <div>
            <dt>Rating</dt>
            <dd>{entry.rating} out of 5</dd>
          </div>
        )}
        {entry.outcomeResults?.map((item) => (
          <div key={item.outcomeId}>
            <dt>{item.title}</dt>
            <dd>{RESULT[item.result].label}</dd>
          </div>
        ))}
        {entry.wentWell || entry.toImprove ? (
          <>
            {entry.wentWell && (
              <div>
                <dt>What went well</dt>
                <dd>{entry.wentWell}</dd>
              </div>
            )}
            {entry.toImprove && (
              <div>
                <dt>What to improve next month</dt>
                <dd>{entry.toImprove}</dd>
              </div>
            )}
          </>
        ) : (
          <div>
            <dt>Notes</dt>
            <dd>{entry.notes}</dd>
          </div>
        )}
      </dl>
    </PagePanel>
  )
}

/** PMS-16: HR's scored questions and two notes for one month, with a 6 month trend. */
export const MonthlyFeedbackForm: React.FC<{
  base: string
  fullName: string
  onBack: () => void
}> = ({ base, fullName, onBack }) => {
  const [month, setMonth] = useState<string | undefined>(undefined)
  const { form, isLoading, hasError, mutate } = useFeedbackForm(base, month)
  const firstName = fullName.split(' ')[0] ?? fullName

  if (isLoading && !form) return <Spinner />
  if (hasError || !form) {
    return (
      <EmptyState
        title="We could not load the feedback"
        description="Check your connection and try again."
        action={<Button onClick={onBack}>Back</Button>}
      />
    )
  }

  return (
    <div className={styles.stack}>
      <PagePanel
        title={`Monthly feedback, ${fullName}`}
        hint={monthLabel(form.month)}
        action={
          <Button size="sm" variant="outline" onClick={onBack}>
            Back
          </Button>
        }>
        <SegmentedControl
          label="Month"
          options={form.months.map((value) => ({
            value,
            label: monthLabel(value, 'short'),
          }))}
          value={[form.month]}
          onChange={([value]) => value && setMonth(value)}
        />
      </PagePanel>
      {form.entry && !form.entry.scores && (
        <Alert variant="info">
          This feedback was given before the scored questions were added.
        </Alert>
      )}
      <div className={styles.split}>
        {form.entry ? (
          <SentFeedback form={form} />
        ) : (
          <Editor
            key={form.month}
            base={base}
            firstName={firstName}
            form={form}
            onSent={() => void mutate()}
          />
        )}
        <Trend trend={form.trend} />
      </div>
    </div>
  )
}
