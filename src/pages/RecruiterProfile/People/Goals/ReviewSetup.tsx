import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import useSWR from 'swr'

import { Alert } from '@/components/feedback/Alert'
import { Select } from '@/components/forms/Select'
import { TextInput } from '@/components/forms/TextInput'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel, StatCard, StatGrid } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { peoplePaths } from '@/features/people/paths'
import {
  RatingLevel,
  ReviewSetup as Setup,
  ReviewSetupInput,
} from '@/features/people/reviewTypes'
import {
  fetchReviewSetup,
  moveReview,
  reviewSetupKey,
  ReviewStep,
  saveReviewSetup,
} from '@/features/people/services/reviewService'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './ReviewSetup.module.scss'

const DAY_MS = 86_400_000
const DEFAULT_OFFSETS = {
  selfOpens: 5,
  managerDue: 16,
  talksFrom: 19,
  talksTo: 30,
}
const MAX_QUESTIONS = 5

const plusDays = (dateOnly: string, days: number) =>
  new Date(Date.parse(`${dateOnly}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10)

const startInput = (setup: Setup): ReviewSetupInput =>
  setup.review
    ? {
        selfOpensOn: setup.review.selfOpensOn,
        managerDueOn: setup.review.managerDueOn,
        talksFrom: setup.review.talksFrom,
        talksTo: setup.review.talksTo,
        questions: setup.review.questions.map(({ departmentId, text }) => ({
          departmentId,
          text,
        })),
      }
    : {
        selfOpensOn: plusDays(
          setup.goalCycle.endsOn,
          DEFAULT_OFFSETS.selfOpens,
        ),
        managerDueOn: plusDays(
          setup.goalCycle.endsOn,
          DEFAULT_OFFSETS.managerDue,
        ),
        talksFrom: plusDays(setup.goalCycle.endsOn, DEFAULT_OFFSETS.talksFrom),
        talksTo: plusDays(setup.goalCycle.endsOn, DEFAULT_OFFSETS.talksTo),
        questions: [],
      }

const SCALE_COLUMNS: ColumnDef<RatingLevel>[] = [
  { key: 'level', header: 'Level', render: (row) => row.level },
  { key: 'name', header: 'Name', render: (row) => row.name },
  { key: 'meaning', header: 'What it means', render: (row) => row.meaning },
]

const STEP_LABELS: Record<ReviewStep, string> = {
  open: 'Open the review',
  release: 'Release reviews to staff',
  close: 'Close the cycle',
}

const STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  open: 'Open',
  released: 'Released',
  closed: 'Closed',
}

const Editor: React.FC<{
  setup: Setup
  reviewKey: string
  onSaved: (setup: Setup) => void
}> = ({ setup, reviewKey, onSaved }) => {
  const [input, setInput] = useState<ReviewSetupInput>(startInput(setup))
  const [pending, setPending] = useState<'save' | ReviewStep | null>(null)
  const [newQuestion, setNewQuestion] = useState({ departmentId: '', text: '' })
  useEffect(() => setInput(startInput(setup)), [setup])
  const status = setup.review?.status ?? 'draft'
  const editable = status === 'draft'
  const departmentName = (id: string) =>
    setup.departments.find((department) => department.id === id)?.name ?? ''
  const countFor = (id: string) =>
    input.questions.filter((question) => question.departmentId === id).length

  const run = async (step: 'save' | ReviewStep) => {
    setPending(step)
    try {
      const saved =
        step === 'save' || (step === 'open' && editable)
          ? await saveReviewSetup(reviewKey, input)
          : setup
      onSaved(step === 'save' ? saved : await moveReview(reviewKey, step))
      notify(
        'success',
        step === 'save' ? 'Draft saved.' : `${STEP_LABELS[step]} done.`,
      )
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not save the review.'))
    } finally {
      setPending(null)
    }
  }

  const addQuestion = () => {
    setInput({ ...input, questions: [...input.questions, newQuestion] })
    setNewQuestion({ departmentId: newQuestion.departmentId, text: '' })
  }

  const dateField = (
    key: keyof Omit<ReviewSetupInput, 'questions'>,
    label: string,
    hint: string,
  ) => (
    <TextInput
      title={label}
      label={label}
      name={key}
      type="date"
      hint={hint}
      value={input[key]}
      disabled={!editable}
      onChange={(event) => setInput({ ...input, [key]: event.target.value })}
    />
  )

  const nextStep: ReviewStep | null =
    status === 'draft'
      ? 'open'
      : status === 'open'
      ? 'release'
      : status === 'released'
      ? 'close'
      : null

  return (
    <div className={styles.stack}>
      <PagePanel title="Dates" hint="Reviews run in three steps.">
        <div className={styles.grid}>
          {dateField(
            'selfOpensOn',
            'Self-review opens',
            'Everyone writes about their quarter.',
          )}
          {dateField(
            'managerDueOn',
            'Manager review due',
            'Managers write and rate.',
          )}
          {dateField(
            'talksFrom',
            'Review conversations from',
            'Manager and report meet.',
          )}
          {dateField(
            'talksTo',
            'Review conversations until',
            'The last day to meet.',
          )}
        </div>
      </PagePanel>

      <PagePanel
        title="What the review asks"
        hint="HR can add questions for a department. They are asked in the self-review.">
        <ul className={styles.list}>
          <li>
            <strong>Goal results</strong>
            <span className={styles.muted}>
              Pulled from approved goals and weekly reports.
            </span>
            <Pill tone="neutral" size="sm">
              Automatic
            </Pill>
          </li>
          <li>
            <strong>Self-review</strong>
            <span className={styles.muted}>
              Each person writes about their quarter.
            </span>
            <Pill tone="neutral" size="sm">
              Required
            </Pill>
          </li>
          <li>
            <strong>Rating</strong>
            <span className={styles.muted}>
              Five levels, with a short description.
            </span>
            <Pill tone="neutral" size="sm">
              Required
            </Pill>
          </li>
        </ul>
        <h3 className={styles.subhead}>Department questions</h3>
        {input.questions.length === 0 ? (
          <p className={styles.muted}>No department questions yet.</p>
        ) : (
          <ul className={styles.list}>
            {input.questions.map((question, index) => (
              <li key={`${question.departmentId}-${index}`}>
                <strong>{departmentName(question.departmentId)}</strong>
                <span>{question.text}</span>
                {editable && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setInput({
                        ...input,
                        questions: input.questions.filter(
                          (_, i) => i !== index,
                        ),
                      })
                    }>
                    Remove
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        {editable && (
          <div className={styles.grid}>
            <Select
              label="Department"
              name="questionDepartment"
              placeholder="Choose a department"
              value={newQuestion.departmentId || null}
              options={setup.departments.map((department) => ({
                value: department.id,
                label: department.name,
              }))}
              onChange={(departmentId) =>
                setNewQuestion({ ...newQuestion, departmentId })
              }
            />
            <TextInput
              title="Question"
              label="Question"
              name="questionText"
              maxLength={300}
              value={newQuestion.text}
              onChange={(event) =>
                setNewQuestion({ ...newQuestion, text: event.target.value })
              }
            />
            <Button
              variant="outline"
              disabled={
                !newQuestion.departmentId ||
                !newQuestion.text.trim() ||
                countFor(newQuestion.departmentId) >= MAX_QUESTIONS
              }
              onClick={addQuestion}>
              Add question
            </Button>
          </div>
        )}
      </PagePanel>

      <PagePanel
        title="Rating scale"
        hint="Used by managers, and checked by HR before release.">
        <DataTable
          columns={SCALE_COLUMNS}
          data={setup.ratingScale}
          getRowKey={(row) => String(row.level)}
          ariaLabel="Rating scale"
          showRowNumber={false}
          variant="plain"
          stackOnMobile
        />
      </PagePanel>

      <PagePanel
        title="Who is included"
        hint="The goal cycle's departments, reviewed by their direct manager.">
        <StatGrid>
          <StatCard label="Included" value={setup.included} />
          <StatCard
            label="New joiners left out"
            value={setup.leftOut}
            caption="Joined less than 60 days before the self-review"
          />
          <StatCard
            label="Goals approved"
            value={`${setup.withApprovedGoals} of ${setup.included}`}
          />
        </StatGrid>
      </PagePanel>

      {status === 'draft' ? (
        <PagePanel title="Before you open">
          <ul className={styles.list}>
            <li>
              <strong>Every person has a manager</strong>
              <Pill
                tone={setup.missingManager === 0 ? 'success' : 'danger'}
                size="sm">
                {setup.missingManager === 0
                  ? 'Checked'
                  : `${setup.missingManager} missing`}
              </Pill>
            </li>
            <li>
              <strong>Goals approved for the quarter</strong>
              <Pill
                tone={
                  setup.withApprovedGoals === setup.included
                    ? 'success'
                    : 'warning'
                }
                size="sm">
                {setup.withApprovedGoals === setup.included
                  ? 'Checked'
                  : `${setup.included - setup.withApprovedGoals} missing`}
              </Pill>
            </li>
          </ul>
        </PagePanel>
      ) : (
        <PagePanel title="Progress">
          <StatGrid>
            <StatCard
              label="Self-reviews written"
              value={`${setup.progress.selfSubmitted} of ${setup.included}`}
            />
            <StatCard
              label="Manager reviews with HR"
              value={`${setup.progress.sentToHr} of ${setup.included}`}
            />
            <StatCard
              label="Released to staff"
              value={setup.progress.released}
            />
          </StatGrid>
        </PagePanel>
      )}

      <div className={styles.actions}>
        {editable && (
          <Button
            variant="outline"
            loading={pending === 'save'}
            onClick={() => void run('save')}>
            Save draft
          </Button>
        )}
        {(status === 'open' || status === 'released') && (
          <Link to={peoplePaths.goalCycleCalibration(setup.goalCycle.id)}>
            Compare ratings
          </Link>
        )}
        {nextStep && (
          <Button
            loading={pending === nextStep}
            disabled={nextStep === 'open' && setup.missingManager > 0}
            onClick={() => void run(nextStep)}>
            {STEP_LABELS[nextStep]}
          </Button>
        )}
      </div>
    </div>
  )
}

/** PMS-47: HR sets up the quarterly review of one goal cycle, opens it, releases it and closes it. */
export const ReviewSetup = () => {
  const { cycleId } = useParams<{ cycleId: string }>()
  const { organizationId } = usePeopleAccess()
  const key =
    organizationId && cycleId ? reviewSetupKey(organizationId, cycleId) : null
  const { data, error, mutate } = useSWR(key, fetchReviewSetup)

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Goal cycles', to: peoplePaths.goalCycles },
          { label: 'Quarterly review' },
        ]}
      />
      <PageHero
        compact
        kicker="Quarterly review"
        title={
          data ? `Set up the ${data.goalCycle.name} review` : 'Quarterly review'
        }
        lead="Choose the dates and the questions. Managers review their direct reports, and staff read the result once you release it."
      />
      {error ? (
        <EmptyState
          title="Couldn't load the review"
          description={getErrorMessage(error, 'Refresh the page to try again.')}
        />
      ) : !data ? (
        <Spinner />
      ) : (
        <>
          {data.goalCycle.status === 'draft' && (
            <Alert variant="info">
              Start the goal cycle before setting up its review.
            </Alert>
          )}
          {data.review && (
            <p className={styles.muted}>
              Status: {STATUS_LABELS[data.review.status]}. Self-review opens{' '}
              {formatDateOnly(data.review.selfOpensOn)}.
            </p>
          )}
          <Editor
            setup={data}
            reviewKey={key!}
            onSaved={(saved) => void mutate(saved, { revalidate: false })}
          />
        </>
      )}
    </PageShell>
  )
}
