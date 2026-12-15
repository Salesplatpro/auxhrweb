import React, { useCallback, useEffect, useRef, useState } from 'react'

import { TextArea } from '@/components/forms/TextArea'
import { Spinner } from '@/components/ui/Spinner'
import { AssessmentStatus } from '@/pages/TalentProfile/TalentAssessment/AssessmentForm'
import {
  useRoleFitAttemptQuery,
  useSubmitRoleFitAnswersMutation,
} from '@/redux/api/talent'
import { getErrorMessage, getErrorStatus } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import { TestKindConfig } from './kinds'
import { OptionList } from './OptionList/OptionList'
import { QuestionStep } from './QuestionStep/QuestionStep'
import styles from './RoleFitTest.module.scss'
import { useApplicationTestsStore, useTestDraft } from './store'

const TICK_MS = 1000
const SECONDS_PER_MINUTE = 60

type RoleFitTestProps = {
  jobId: string
  config: TestKindConfig
  context: string
  draftKey: string
  onFinished: (answered: number, total: number) => void
}

const secondsLeft = (endsAt: string) =>
  Math.max(0, Math.ceil((new Date(endsAt).getTime() - Date.now()) / TICK_MS))

const clock = (seconds: number) =>
  `${Math.floor(seconds / SECONDS_PER_MINUTE)}:${String(
    seconds % SECONDS_PER_MINUTE,
  ).padStart(2, '0')}`

const isAnswered = (value: number | string | undefined) =>
  typeof value === 'number' || (typeof value === 'string' && !!value.trim())

export const RoleFitTest = ({
  jobId,
  config,
  context,
  draftKey,
  onFinished,
}: RoleFitTestProps) => {
  const { data, error, isLoading, refetch } = useRoleFitAttemptQuery(jobId)
  const [submitAnswers, { isLoading: submitting }] =
    useSubmitRoleFitAnswersMutation()
  const draft = useTestDraft(draftKey)
  const { setAnswer, setIndex, keepOnly, clear } = useApplicationTestsStore()
  const [left, setLeft] = useState<number | null>(null)
  const sent = useRef(false)

  const questions = data?.questions ?? []
  const ids = questions.map((question) => question.id).join(',')

  useEffect(() => {
    if (ids) keepOnly(draftKey, ids.split(','))
  }, [ids, draftKey, keepOnly])

  const submit = useCallback(async () => {
    if (sent.current) return
    sent.current = true
    const answers = Object.fromEntries(
      questions
        .filter((question) => isAnswered(draft.answers[question.id]))
        .map((question) => [question.id, draft.answers[question.id]!]),
    )
    const finish = () => {
      clear(draftKey)
      onFinished(Object.keys(answers).length, questions.length)
    }
    try {
      await submitAnswers({ jobId, answers }).unwrap()
      finish()
    } catch (submitError) {
      if (getErrorStatus(submitError) === 409) {
        finish()
        return
      }
      sent.current = false
      notify(
        'error',
        getErrorMessage(
          submitError,
          'We couldn’t send your answers. Try again.',
        ),
      )
    }
  }, [
    questions,
    draft.answers,
    clear,
    draftKey,
    onFinished,
    submitAnswers,
    jobId,
  ])

  useEffect(() => {
    if (!data) return
    const tick = () => setLeft(secondsLeft(data.endsAt))
    tick()
    const timer = window.setInterval(tick, TICK_MS)
    return () => window.clearInterval(timer)
  }, [data])

  useEffect(() => {
    if (left === 0) void submit()
  }, [left, submit])

  if (isLoading) return <Spinner fullPage />
  if (error || !data || questions.length === 0) {
    return (
      <AssessmentStatus
        error
        message={getErrorMessage(error, 'We couldn’t load this test.')}
        actionLabel="Try again"
        onAction={() => void refetch()}
      />
    )
  }

  const index = Math.min(draft.index, questions.length - 1)
  const question = questions[index]!
  const value = draft.answers[question.id]
  const isLast = index === questions.length - 1

  return (
    <div className={styles.wrap}>
      <p className={styles.timer} role="timer" aria-live="off">
        Time left {left === null ? '' : clock(left)}
      </p>
      <QuestionStep
        kind={config}
        context={`${context} · ${question.skill}`}
        index={index}
        total={questions.length}
        question={question.question}
        hint={
          question.kind === 'multiple_choice'
            ? 'Pick one answer. Your answers send themselves when time runs out.'
            : 'Write your answer. Your answers send themselves when time runs out.'
        }
        canGoNext={!submitting}
        isLast={isLast}
        submitting={submitting}
        onBack={() => setIndex(draftKey, index - 1)}
        onNext={() => (isLast ? void submit() : setIndex(draftKey, index + 1))}>
        {question.kind === 'multiple_choice' ? (
          <OptionList
            name={question.id}
            options={question.options}
            selected={typeof value === 'number' ? value : undefined}
            onSelect={(option) => setAnswer(draftKey, question.id, option)}
          />
        ) : (
          <TextArea
            title="Your answer"
            name={question.id}
            value={String(value ?? '')}
            rows={6}
            onChange={(event) =>
              setAnswer(draftKey, question.id, event.target.value)
            }
          />
        )}
      </QuestionStep>
    </div>
  )
}
