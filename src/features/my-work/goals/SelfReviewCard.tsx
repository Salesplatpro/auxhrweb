import React, { useState } from 'react'
import useSWR from 'swr'

import { TextArea } from '@/components/forms/TextArea'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button } from '@/components/ui'
import styles from '@/features/people/components/reviews/Reviews.module.scss'
import { MyReview } from '@/features/people/reviewTypes'
import {
  fetchMyReview,
  myReviewKey,
  submitSelfReview,
} from '@/features/people/services/reviewService'
import {
  formatDateOnly,
  todayDateOnly,
} from '@/features/people/utils/formatDate'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

const MAX_TEXT = 3000
const MAX_ANSWER = 1000

const Written: React.FC<{ review: NonNullable<MyReview['selfReview']> }> = ({
  review,
}) => (
  <dl className={styles.facts}>
    <div>
      <dt>About the quarter</dt>
      <dd>{review.text}</dd>
    </div>
    {review.answers.map((answer) => (
      <div key={answer.questionId}>
        <dt>{answer.question}</dt>
        <dd>{answer.answer}</dd>
      </div>
    ))}
  </dl>
)

const Editor: React.FC<{
  staffId: string
  questions: MyReview['questions']
  onSent: (view: MyReview) => void
}> = ({ staffId, questions, onSent }) => {
  const [text, setText] = useState('')
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [sending, setSending] = useState(false)
  const ready =
    !!text.trim() &&
    questions.every((question) => !!answers[question.id]?.trim())

  const send = async () => {
    setSending(true)
    try {
      onSent(
        await submitSelfReview(staffId, {
          text,
          answers: questions.map((question) => ({
            questionId: question.id,
            answer: answers[question.id] ?? '',
          })),
        }),
      )
      notify('success', 'Self-review sent to your manager.')
    } catch (error) {
      notify(
        'error',
        getErrorMessage(error, 'Could not send your self-review.'),
      )
    } finally {
      setSending(false)
    }
  }

  return (
    <div className={styles.stack}>
      <TextArea
        title="How did your quarter go?"
        name="selfReview"
        rows={4}
        maxLength={MAX_TEXT}
        required
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {questions.map((question) => (
        <TextArea
          key={question.id}
          title={question.text}
          name={`answer-${question.id}`}
          rows={3}
          maxLength={MAX_ANSWER}
          required
          value={answers[question.id] ?? ''}
          onChange={(event) =>
            setAnswers({ ...answers, [question.id]: event.target.value })
          }
        />
      ))}
      <div className={styles.actions}>
        <Button loading={sending} disabled={!ready} onClick={() => void send()}>
          Send self-review
        </Button>
      </div>
    </div>
  )
}

/** PMS-48 for staff: write the self-review, then read the manager's review once HR releases it. */
export const SelfReviewCard: React.FC<{ staffId: string }> = ({ staffId }) => {
  const { data, mutate } = useSWR(myReviewKey(staffId), fetchMyReview)
  const review = data?.review
  if (!data || !review) return null

  const notYet = review.selfOpensOn > todayDateOnly()
  const hint = data.selfReview
    ? `Sent on ${formatDateOnly(
        data.selfReview.submittedAt.slice(0, 10),
      )}. It is final.`
    : review.canWrite
    ? `Your manager reads this before writing your review, due ${formatDateOnly(
        review.managerDueOn,
      )}.`
    : notYet
    ? `Opens on ${formatDateOnly(review.selfOpensOn)}.`
    : 'The self-review is closed.'

  return (
    <>
      <PagePanel title={`Self-review, ${review.goalCycleName}`} hint={hint}>
        {data.selfReview ? (
          <Written review={data.selfReview} />
        ) : review.canWrite ? (
          <Editor
            staffId={staffId}
            questions={data.questions}
            onSent={(view) => void mutate(view, { revalidate: false })}
          />
        ) : notYet ? (
          <p className={styles.muted}>You can write it from that day.</p>
        ) : null}
      </PagePanel>
      {data.managerReview && (
        <PagePanel
          title="Your quarterly review"
          hint={`From ${
            data.managerReview.authorName
          }. Talk it through between ${formatDateOnly(
            review.talksFrom,
          )} and ${formatDateOnly(review.talksTo)}.`}>
          <dl className={styles.facts}>
            {data.managerReview.ratingName && (
              <div>
                <dt>Overall rating</dt>
                <dd>{data.managerReview.ratingName}</dd>
              </div>
            )}
            <div>
              <dt>Summary</dt>
              <dd>{data.managerReview.summary}</dd>
            </div>
            {data.managerReview.focus && (
              <div>
                <dt>Focus for next quarter</dt>
                <dd>{data.managerReview.focus}</dd>
              </div>
            )}
          </dl>
        </PagePanel>
      )}
    </>
  )
}
