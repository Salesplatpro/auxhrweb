import React, { useState } from 'react'
import useSWR, { useSWRConfig } from 'swr'

import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { TextArea } from '@/components/forms/TextArea'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button, EmptyState } from '@/components/ui'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Pill } from '@/components/ui/Pill'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { Spinner } from '@/components/ui/Spinner'
import {
  Answers,
  Relation,
  RequestRow,
} from '@/features/people/feedback360Types'
import {
  fetchRequestForm,
  fetchRequests,
  requestFormKey,
  requestsKey,
  saveDraft,
  sendAnswers,
} from '@/features/people/services/feedback360Service'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './Feedback.module.scss'

const RATINGS = ['1', '2', '3', '4', '5'].map((value) => ({
  value,
  label: value,
}))

const MAX_COMMENT = 1000

const PRIVACY: Record<Relation, string> = {
  self: 'Only you and the average of your own answers are shown to you. HR sees whether you have sent it, not what you wrote.',
  manager:
    'Your ratings are shown as your manager’s ratings. Your comments are never shown.',
  peer: 'Your answers are anonymous. They are only shown as an average with other peers once at least three have sent theirs. Comments are never shown word for word.',
  direct_report:
    'Your answers are anonymous. They are only shown as an average with other direct reports once at least three have sent theirs. Comments are never shown word for word.',
}

const STATE: Record<
  RequestRow['state'],
  { label: string; tone: 'success' | 'neutral' | 'warning' }
> = {
  not_started: { label: 'Not started', tone: 'neutral' },
  draft: { label: 'Draft saved', tone: 'warning' },
  sent: { label: 'Sent', tone: 'success' },
}

const FormView: React.FC<{
  staffId: string
  requestId: string
  onClose: () => void
}> = ({ staffId, requestId, onClose }) => {
  const key = requestFormKey(staffId, requestId)
  const { mutate } = useSWRConfig()
  const { data: form } = useSWR(key, fetchRequestForm, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    shouldRetryOnError: false,
  })
  const [draft, setDraft] = useState<Answers | null>(null)
  const [isBusy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)

  if (!form) return <Spinner />
  const answers = draft ?? form.answers
  const answered =
    form.questions.rated.filter((q) => answers.ratings[q.key] !== undefined)
      .length +
    form.questions.comments.filter(
      (q) => (answers.comments[q.key] ?? '').trim() !== '',
    ).length
  const readOnly = !form.canEdit
  const complete = form.questions.rated.every(
    (q) => answers.ratings[q.key] !== undefined,
  )

  const run = async (send: boolean) => {
    setBusy(true)
    try {
      await (send ? sendAnswers : saveDraft)(staffId, requestId, answers)
      notify('success', send ? 'Your feedback was sent.' : 'Draft saved.')
      await Promise.all([mutate(key), mutate(requestsKey(staffId))])
      if (send) onClose()
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not save your answers.'))
    } finally {
      setBusy(false)
      setConfirming(false)
    }
  }

  return (
    <PagePanel
      title={`Feedback about ${form.subjectName}`}
      hint={`${form.cycleName}. Due ${formatDateOnly(
        form.answersDueOn,
      )}. ${answered} of ${form.total} answered.`}
      action={
        <Button variant="ghost" onClick={onClose}>
          Back
        </Button>
      }>
      <div className={styles.stack}>
        <p className={styles.muted}>{PRIVACY[form.relation]}</p>
        {form.questions.rated.map((question) => (
          <div key={question.key} className={styles.question}>
            <SegmentedControl
              label={question.text}
              options={RATINGS}
              value={
                answers.ratings[question.key] === undefined
                  ? []
                  : [String(answers.ratings[question.key])]
              }
              disabled={readOnly}
              onChange={([value]) =>
                setDraft({
                  ...answers,
                  ratings: {
                    ...answers.ratings,
                    [question.key]: Number(value),
                  },
                })
              }
            />
          </div>
        ))}
        {form.questions.comments.map((question) => (
          <TextArea
            key={question.key}
            title={question.text}
            name={`comment-${question.key}`}
            value={answers.comments[question.key] ?? ''}
            maxLength={MAX_COMMENT}
            disabled={readOnly}
            onChange={(event) =>
              setDraft({
                ...answers,
                comments: {
                  ...answers.comments,
                  [question.key]: event.target.value,
                },
              })
            }
          />
        ))}
        {readOnly ? (
          <p className={styles.muted}>
            {form.state === 'sent'
              ? 'This was sent and can no longer be changed.'
              : 'The time to answer has passed.'}
          </p>
        ) : (
          <div className={styles.actions}>
            <Button
              variant="outline"
              disabled={isBusy}
              onClick={() => void run(false)}>
              Save draft
            </Button>
            <Button
              disabled={isBusy || !complete}
              onClick={() => setConfirming(true)}>
              Send feedback
            </Button>
          </div>
        )}
      </div>
      {confirming && (
        <ConfirmDialog
          open
          title="Send this feedback?"
          description="You can't change it after it is sent."
          confirmLabel="Send"
          isConfirming={isBusy}
          onConfirm={() => void run(true)}
          onCancel={() => setConfirming(false)}
        />
      )}
    </PagePanel>
  )
}

/** PMS-56: the requests this person has been asked to answer, each saved as a draft until sent. */
export const GiveFeedback: React.FC<{ staffId: string }> = ({ staffId }) => {
  const { data, isLoading, error } = useSWR(
    requestsKey(staffId),
    fetchRequests,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      shouldRetryOnError: false,
    },
  )
  const [openId, setOpenId] = useState<string | null>(null)

  if (openId) {
    return (
      <FormView
        staffId={staffId}
        requestId={openId}
        onClose={() => setOpenId(null)}
      />
    )
  }

  const columns: ColumnDef<RequestRow>[] = [
    { key: 'about', header: 'About', render: (row) => row.subjectName },
    { key: 'round', header: 'Round', render: (row) => row.cycleName },
    {
      key: 'due',
      header: 'Due',
      render: (row) => formatDateOnly(row.answersDueOn),
    },
    {
      key: 'state',
      header: 'State',
      render: (row) => (
        <Pill tone={STATE[row.state].tone} size="sm">
          {STATE[row.state].label}
        </Pill>
      ),
    },
    {
      key: 'open',
      header: '',
      render: (row) => (
        <Button size="sm" variant="outline" onClick={() => setOpenId(row.id)}>
          {row.state === 'sent' ? 'View' : 'Give feedback'}
        </Button>
      ),
    },
  ]

  return (
    <PagePanel
      title="Feedback I'm asked to give"
      hint="Answers are saved as a draft until you send them.">
      {isLoading ? (
        <Spinner />
      ) : error || !data ? (
        <EmptyState
          title="Couldn't load your requests"
          description="Refresh the page to try again."
        />
      ) : data.length === 0 ? (
        <EmptyState
          title="Nothing to answer"
          description="You will see requests here when a round opens."
        />
      ) : (
        <DataTable
          columns={columns}
          data={data}
          getRowKey={(row) => row.id}
          ariaLabel="Feedback requests"
          showRowNumber={false}
          variant="plain"
          stackOnMobile
        />
      )}
    </PagePanel>
  )
}
