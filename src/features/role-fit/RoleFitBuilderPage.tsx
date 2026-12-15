import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import useSWR from 'swr'

import { Alert } from '@/components/feedback'
import { TextInput } from '@/components/forms'
import { Select } from '@/components/forms/Select'
import { TagInput } from '@/components/forms/TagInput/TagInput'
import { PageHeaderTitle } from '@/components/layout/PageHeaderTitle'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { ColumnDef, DataTable } from '@/components/ui/DataTable'
import { Drawer } from '@/components/ui/Drawer/Drawer'
import { Spinner } from '@/components/ui/Spinner'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import { QuestionDrawer } from './QuestionDrawer'
import styles from './RoleFitBuilderPage.module.scss'
import {
  addRoleFitQuestion,
  deleteRoleFitQuestion,
  draftRoleFitQuestions,
  fetchRoleFitPreview,
  fetchRoleFitTest,
  publishRoleFitTest,
  replaceRoleFitQuestion,
  roleFitKey,
  saveRoleFitSettings,
  updateRoleFitQuestion,
} from './roleFitService'
import {
  KIND_LABEL,
  MAX_PASS_MARK,
  MAX_TIME_LIMIT,
  MIN_TIME_LIMIT,
  OPTION_LETTERS,
  RETAKE_WAIT_DAYS,
  totalMinutes,
} from './rules'
import type {
  RoleFitQuestion,
  RoleFitQuestionInput,
  RoleFitSettings,
  RoleFitTest,
} from './types'

const MAX_SKILLS = 10

const ORDER_OPTIONS = [
  { value: 'random', label: 'Random' },
  { value: 'fixed', label: 'Same for everyone' },
]

const RETAKE_OPTIONS = [
  { value: 'no', label: 'Not allowed' },
  { value: 'yes', label: `One retake after ${RETAKE_WAIT_DAYS} days` },
]

type Rules = Required<Omit<RoleFitSettings, 'skills'>>

const rulesOf = (test: RoleFitTest): Rules => ({
  passMark: test.passMark,
  timeLimitMinutes: test.timeLimitMinutes,
  randomOrder: test.randomOrder,
  retakesAllowed: test.retakesAllowed,
})

const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

export const RoleFitBuilderPage = () => {
  const { jobId = '' } = useParams<{ jobId: string }>()
  const { data, error, isLoading, mutate } = useSWR(
    roleFitKey(jobId),
    () => fetchRoleFitTest(jobId),
    { revalidateOnFocus: false },
  )
  const [busy, setBusy] = useState<string | null>(null)
  const [editing, setEditing] = useState<RoleFitQuestion | 'new' | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [rules, setRules] = useState<Rules | null>(null)
  const preview = useSWR(
    previewOpen ? `${roleFitKey(jobId)}/preview` : null,
    () => fetchRoleFitPreview(jobId),
  )

  useEffect(() => {
    if (data) setRules(rulesOf(data))
  }, [data])

  if (isLoading) return <Spinner fullPage />
  if (error || !data || !rules) {
    return (
      <PageShell wide>
        <EmptyState
          title="We could not load the role-fit test"
          description={getErrorMessage(
            error,
            'Check your connection and try again.',
          )}
          action={<Button onClick={() => void mutate()}>Try again</Button>}
        />
      </PageShell>
    )
  }

  const run = async (
    key: string,
    action: () => Promise<RoleFitTest>,
    success?: (test: RoleFitTest) => string,
  ) => {
    setBusy(key)
    try {
      const test = await action()
      await mutate(test, { revalidate: false })
      if (success) notify('success', success(test))
      return true
    } catch (actionError) {
      notify(
        'error',
        getErrorMessage(actionError, 'That did not work. Try again.'),
      )
      return false
    } finally {
      setBusy(null)
    }
  }

  const saveQuestion = async (input: RoleFitQuestionInput) => {
    const target = editing
    const saved = await run('question', () =>
      target && target !== 'new'
        ? updateRoleFitQuestion(jobId, target.id, input)
        : addRoleFitQuestion(jobId, input),
    )
    if (saved) setEditing(null)
  }

  const rulesChanged = JSON.stringify(rules) !== JSON.stringify(rulesOf(data))
  const rulesValid =
    rules.passMark >= 0 &&
    rules.passMark <= MAX_PASS_MARK &&
    rules.timeLimitMinutes >= MIN_TIME_LIMIT &&
    rules.timeLimitMinutes <= MAX_TIME_LIMIT
  const questionMinutes = totalMinutes(data.questions)
  const title = `Role-fit test, ${data.roleName ?? 'this job'}`

  const columns: ColumnDef<RoleFitQuestion>[] = [
    { key: 'no', header: 'No', render: (row) => row.position },
    {
      key: 'question',
      header: 'Question',
      render: (row) => <span className={styles.question}>{row.question}</span>,
    },
    { key: 'skill', header: 'Skill', render: (row) => row.skill },
    { key: 'kind', header: 'Type', render: (row) => KIND_LABEL[row.kind] },
    { key: 'time', header: 'Time', render: (row) => `${row.minutes} min` },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <div className={styles.rowActions}>
          <Button size="sm" variant="ghost" onClick={() => setEditing(row)}>
            Edit
          </Button>
          <Button
            size="sm"
            variant="ghost"
            loading={busy === `replace-${row.id}`}
            onClick={() =>
              void run(`replace-${row.id}`, () =>
                replaceRoleFitQuestion(jobId, row.id),
              )
            }>
            Replace
          </Button>
          <Button
            size="sm"
            variant="ghost"
            loading={busy === `remove-${row.id}`}
            onClick={() =>
              void run(`remove-${row.id}`, () =>
                deleteRoleFitQuestion(jobId, row.id),
              )
            }>
            Remove
          </Button>
        </div>
      ),
    },
  ]

  return (
    <PageShell wide>
      <PageHeaderTitle
        breadcrumbs={[
          { label: 'Jobs', to: '/recruiterDashboard/myJobPosts' },
          {
            label: data.roleName ?? 'Job',
            to: `/recruiterDashboard/jobdetail/${jobId}`,
          },
          { label: 'Role-fit test' },
        ]}
        title={title}
        description="Tests the skills this job needs. Candidates take it as a timed step after they apply."
        actions={
          <div className={styles.actions}>
            <Button
              variant="outline"
              disabled={!data.questions.length}
              onClick={() => setPreviewOpen(true)}>
              Preview as a candidate
            </Button>
            <Button
              loading={busy === 'publish'}
              disabled={!data.questions.length || data.status === 'published'}
              onClick={() =>
                void run(
                  'publish',
                  () => publishRoleFitTest(jobId),
                  () => 'Test published. New candidates take it as a step.',
                )
              }>
              {data.status === 'published' ? 'Published' : 'Publish test'}
            </Button>
          </div>
        }
      />

      {data.live && data.status === 'draft' && (
        <Alert variant="warning">
          Your changes are not live yet. Candidates take the version published
          on {day(data.publishedAt!)} until you publish again.
        </Alert>
      )}
      {!data.live && (
        <Alert variant="info">
          Candidates don&apos;t see this test until you publish it. Publishing
          adds it to the job&apos;s steps for new applicants and anyone who
          hasn&apos;t started a step yet.
        </Alert>
      )}

      <PagePanel
        title="Skills tested"
        hint="Questions are written across these skills."
        action={
          <Button
            variant="outline"
            loading={busy === 'draft'}
            disabled={!data.skills.length}
            onClick={() =>
              void run(
                'draft',
                () => draftRoleFitQuestions(jobId),
                (test) =>
                  `AuxHR drafted ${
                    test.questions.length - data.questions.length
                  } questions. Edit, replace or remove any of them before you publish.`,
              )
            }>
            Draft questions with AI
          </Button>
        }>
        <TagInput
          name="skills"
          label="Skills"
          value={data.skills}
          maxTags={MAX_SKILLS}
          placeholder="Add a skill, such as Forecasting"
          onChange={(skills) =>
            void run('skills', () => saveRoleFitSettings(jobId, { skills }))
          }
        />
      </PagePanel>

      <PagePanel
        title="Questions"
        hint={
          data.questions.length
            ? `${data.questions.length} questions, ${questionMinutes} minutes in total`
            : undefined
        }
        action={
          <Button
            variant="outline"
            disabled={!data.skills.length}
            onClick={() => setEditing('new')}>
            Add a question
          </Button>
        }>
        {data.questions.length ? (
          <DataTable
            columns={columns}
            data={data.questions}
            getRowKey={(row) => row.id}
            ariaLabel="Questions"
          />
        ) : (
          <p className={styles.muted}>
            {data.skills.length
              ? 'No questions yet. Draft them with AI or add your own.'
              : 'Add the skills to test first.'}
          </p>
        )}
      </PagePanel>

      <PagePanel title="Scoring and rules">
        <div className={styles.rules}>
          <TextInput
            title="Pass mark"
            name="passMark"
            label="Pass mark, in percent"
            type="number"
            inputMode="numeric"
            value={rules.passMark}
            onChange={(event) =>
              setRules({ ...rules, passMark: Number(event.target.value) })
            }
          />
          <p className={styles.muted}>
            Candidates below it don&apos;t move on.
          </p>
          <TextInput
            title="Time limit"
            name="timeLimitMinutes"
            label="Time limit, in minutes"
            type="number"
            inputMode="numeric"
            value={rules.timeLimitMinutes}
            onChange={(event) =>
              setRules({
                ...rules,
                timeLimitMinutes: Number(event.target.value),
              })
            }
          />
          <p className={styles.muted}>
            Counted from the first question. Answers sent after it don&apos;t
            count.
          </p>
          <Select
            label="Question order"
            name="randomOrder"
            value={rules.randomOrder ? 'random' : 'fixed'}
            options={ORDER_OPTIONS}
            onChange={(value) =>
              setRules({ ...rules, randomOrder: value === 'random' })
            }
          />
          <Select
            label="Retakes"
            name="retakesAllowed"
            value={rules.retakesAllowed ? 'yes' : 'no'}
            options={RETAKE_OPTIONS}
            onChange={(value) =>
              setRules({ ...rules, retakesAllowed: value === 'yes' })
            }
          />
          <p className={styles.muted}>
            {rules.retakesAllowed
              ? `A candidate who fails can take it once more after ${RETAKE_WAIT_DAYS} days.`
              : 'A candidate takes the test once. A fail ends their application.'}
          </p>
          <div>
            <Button
              loading={busy === 'rules'}
              disabled={!rulesChanged || !rulesValid}
              onClick={() =>
                void run(
                  'rules',
                  () => saveRoleFitSettings(jobId, rules),
                  () => 'Rules saved',
                )
              }>
              Save rules
            </Button>
          </div>
        </div>
      </PagePanel>

      <QuestionDrawer
        open={editing !== null}
        skills={data.skills}
        question={editing === 'new' ? null : editing}
        saving={busy === 'question'}
        onClose={() => setEditing(null)}
        onSave={(input) => void saveQuestion(input)}
      />

      <Drawer
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Preview as a candidate"
        subtitle={
          preview.data
            ? `${preview.data.questions.length} questions, ${preview.data.timeLimitMinutes} minutes`
            : undefined
        }>
        {preview.isLoading ? (
          <Spinner />
        ) : (
          <ol className={styles.preview}>
            {(preview.data?.questions ?? []).map((question) => (
              <li key={question.id} className={styles.previewItem}>
                <p className={styles.question}>{question.question}</p>
                {question.kind === 'multiple_choice' ? (
                  <ul className={styles.options}>
                    {question.options.map((option, index) => (
                      <li key={OPTION_LETTERS[index]}>
                        {OPTION_LETTERS[index]}. {option}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={styles.muted}>Written answer</p>
                )}
              </li>
            ))}
          </ol>
        )}
      </Drawer>
    </PageShell>
  )
}
