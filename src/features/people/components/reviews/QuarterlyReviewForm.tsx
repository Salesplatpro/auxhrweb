import React, { useState } from 'react'

import { Alert } from '@/components/feedback/Alert'
import { Select } from '@/components/forms/Select'
import { TextArea } from '@/components/forms/TextArea/TextArea'
import { TextInput } from '@/components/forms/TextInput'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button, EmptyState } from '@/components/ui'
import { Pill } from '@/components/ui/Pill'
import { SegmentedControl } from '@/components/ui/SegmentedControl/SegmentedControl'
import { Spinner } from '@/components/ui/Spinner'
import { useCycleReviewForm } from '@/features/people/hooks/useReviews'
import {
  CycleReviewForm,
  CycleReviewInput,
} from '@/features/people/reviewTypes'
import {
  saveCycleReviewDraft,
  sendCycleReview,
} from '@/features/people/services/reviewService'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { formatTimeAgo } from '@/utils/calculateDaysFromCreation'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './Reviews.module.scss'

const MAX_COMMENT = 1000
const MAX_TEXT = 3000
const SCORES = ['1', '2', '3', '4', '5'].map((value) => ({
  value,
  label: value,
}))

const startInput = (form: CycleReviewForm): CycleReviewInput => {
  const draft = form.draft?.content
  return {
    goals: form.goals.map((goal) => {
      const line = draft?.goals.find((item) => item.goalId === goal.goalId)
      return {
        goalId: goal.goalId,
        score: line?.score ?? null,
        comment: line?.comment ?? '',
      }
    }),
    summary: draft?.summary ?? '',
    focus: draft?.focus ?? '',
    ...(draft?.rating ? { rating: draft.rating } : {}),
  }
}

const NO_RATING = ''

const ratingLabel = (
  form: CycleReviewForm,
  level: number | null | undefined,
) => {
  const item = form.ratingScale?.find((entry) => entry.level === level)
  return item ? `${item.level}, ${item.name}. ${item.meaning}` : null
}

const Editor: React.FC<{
  base: string
  firstName: string
  form: CycleReviewForm
  onSent: () => void
}> = ({ base, firstName, form, onSent }) => {
  const cycle = form.cycle!
  const [input, setInput] = useState<CycleReviewInput>(startInput(form))
  const [savedAt, setSavedAt] = useState<string | null>(
    form.draft?.savedAt ?? null,
  )
  const [pending, setPending] = useState<'draft' | 'send' | null>(null)
  const ready =
    input.goals.length > 0 &&
    input.goals.every((line) => line.score !== null) &&
    !!input.summary.trim()

  const changeLine = (
    index: number,
    patch: Partial<CycleReviewInput['goals'][number]>,
  ) =>
    setInput({
      ...input,
      goals: input.goals.map((line, i) =>
        i === index ? { ...line, ...patch } : line,
      ),
    })

  const run = async (kind: 'draft' | 'send') => {
    setPending(kind)
    try {
      if (kind === 'draft') {
        setSavedAt((await saveCycleReviewDraft(base, cycle.id, input)).savedAt)
      } else {
        await sendCycleReview(base, cycle.id, input)
        notify('success', `Review sent to ${firstName}.`)
        onSent()
      }
    } catch (error) {
      notify(
        'error',
        getErrorMessage(
          error,
          kind === 'draft'
            ? 'We could not save the draft.'
            : 'We could not send the review.',
        ),
      )
    } finally {
      setPending(null)
    }
  }

  return (
    <>
      <PagePanel
        title="Goal scores"
        hint="Score each goal from 1 (missed) to 5 (beyond the target).">
        {form.goals.length === 0 ? (
          <p className={styles.muted}>
            {firstName} has no goals in this cycle yet.
          </p>
        ) : (
          <ul className={styles.goals}>
            {form.goals.map((goal, index) => (
              <li key={goal.goalId}>
                <div className={styles.goalHead}>
                  <strong>{goal.title}</strong>
                  <span className={styles.muted}>
                    {goal.progress}% progress.{' '}
                    {goal.selfScore === null
                      ? `${firstName} has not scored this goal.`
                      : `${firstName} scored ${goal.selfScore}.`}
                  </span>
                </div>
                <SegmentedControl
                  label={`Your score for ${goal.title}`}
                  options={SCORES}
                  value={
                    input.goals[index]?.score
                      ? [String(input.goals[index]!.score)]
                      : []
                  }
                  onChange={([value]) =>
                    changeLine(index, { score: value ? Number(value) : null })
                  }
                />
                <TextInput
                  title={`Your comment on ${goal.title}`}
                  label="Your comment"
                  name={`comment-${goal.goalId}`}
                  maxLength={MAX_COMMENT}
                  placeholder="Add your score and a short note"
                  value={input.goals[index]?.comment ?? ''}
                  onChange={(event) =>
                    changeLine(index, { comment: event.target.value })
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </PagePanel>
      <PagePanel
        title="Overall review"
        hint={`Visible to ${firstName} and HR after you send it.`}>
        <div className={styles.stack}>
          <TextArea
            title="Summary of the quarter"
            name="summary"
            rows={4}
            maxLength={MAX_TEXT}
            required
            value={input.summary}
            onChange={(event) =>
              setInput({ ...input, summary: event.target.value })
            }
          />
          <TextArea
            title="Focus for next quarter"
            name="focus"
            rows={3}
            maxLength={MAX_TEXT}
            value={input.focus}
            onChange={(event) =>
              setInput({ ...input, focus: event.target.value })
            }
          />
          {form.ratingScale && (
            <Select
              label="Overall rating (optional)"
              name="rating"
              placeholder="No overall rating"
              value={input.rating ? String(input.rating) : NO_RATING}
              options={[
                { value: NO_RATING, label: 'No overall rating' },
                ...form.ratingScale.map((item) => ({
                  value: String(item.level),
                  label: `${item.level}, ${item.name}`,
                  description: item.meaning,
                })),
              ]}
              onChange={(value) =>
                setInput({ ...input, rating: value ? Number(value) : null })
              }
            />
          )}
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
              Send review
            </Button>
          </div>
        </div>
      </PagePanel>
    </>
  )
}

const SentReview: React.FC<{ form: CycleReviewForm }> = ({ form }) => {
  const review = form.review!
  return (
    <>
      <PagePanel
        title="Goal scores"
        hint={`Sent by ${review.authorName} on ${formatDateOnly(
          review.sentAt.slice(0, 10),
        )}.`}>
        <ul className={styles.goals}>
          {review.goals.map((goal) => (
            <li key={goal.goalId}>
              <div className={styles.goalHead}>
                <strong>{goal.title}</strong>
                <span className={styles.muted}>
                  {goal.progress}% progress. Score {goal.score} out of 5.
                </span>
              </div>
              {goal.comment && <p>{goal.comment}</p>}
            </li>
          ))}
        </ul>
      </PagePanel>
      <PagePanel title="Overall review">
        <dl className={styles.facts}>
          <div>
            <dt>Summary of the quarter</dt>
            <dd>{review.summary}</dd>
          </div>
          {review.focus && (
            <div>
              <dt>Focus for next quarter</dt>
              <dd>{review.focus}</dd>
            </div>
          )}
          {ratingLabel(form, review.rating) && (
            <div>
              <dt>Overall rating</dt>
              <dd>{ratingLabel(form, review.rating)}</dd>
            </div>
          )}
        </dl>
      </PagePanel>
    </>
  )
}

/** PMS-15: the manager scores each goal in the person's current cycle and writes the overall review. */
export const QuarterlyReviewForm: React.FC<{
  base: string
  fullName: string
  onBack: () => void
}> = ({ base, fullName, onBack }) => {
  const { form, isLoading, hasError, mutate } = useCycleReviewForm(base)
  const firstName = fullName.split(' ')[0] ?? fullName

  if (isLoading) return <Spinner />
  if (hasError || !form) {
    return (
      <EmptyState
        title="We could not load the review"
        description="Check your connection and try again."
        action={<Button onClick={onBack}>Back</Button>}
      />
    )
  }

  const back = (
    <Button size="sm" variant="outline" onClick={onBack}>
      Back
    </Button>
  )

  if (!form.cycle) {
    return (
      <PagePanel title={`Quarterly review, ${fullName}`} action={back}>
        <p className={styles.muted}>
          No goal cycle covers {firstName} right now, so there is nothing to
          review yet.
        </p>
      </PagePanel>
    )
  }

  return (
    <div className={styles.stack}>
      <PagePanel
        title={`Quarterly review, ${fullName}`}
        hint={`${form.cycle.name}, ${formatDateOnly(
          form.cycle.startsOn,
        )} to ${formatDateOnly(form.cycle.endsOn)}`}
        action={
          <span className={styles.row}>
            <Pill tone={form.review ? 'success' : 'neutral'} size="sm">
              {form.review ? 'Sent' : 'Not sent yet'}
            </Pill>
            {back}
          </span>
        }>
        <Alert variant="info">
          {firstName}&apos;s own scores show next to each goal when there are
          any. Sent reviews cannot be changed.
        </Alert>
      </PagePanel>
      {form.review ? (
        <SentReview form={form} />
      ) : (
        <Editor
          base={base}
          firstName={firstName}
          form={form}
          onSent={() => void mutate()}
        />
      )}
    </div>
  )
}
