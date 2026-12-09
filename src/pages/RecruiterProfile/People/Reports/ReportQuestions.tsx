import React, { useState } from 'react'

import { TagInput } from '@/components/forms/TagInput/TagInput'
import { TextInput } from '@/components/forms/TextInput'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { Drawer } from '@/components/ui/Drawer/Drawer'
import { Pill } from '@/components/ui/Pill'
import { SegmentedControl } from '@/components/ui/SegmentedControl/SegmentedControl'
import { Spinner } from '@/components/ui/Spinner'
import { QuestionField } from '@/features/my-work/report/QuestionField'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { useQuestionSets } from '@/features/people/hooks/useReports'
import { peoplePaths } from '@/features/people/paths'
import {
  AnswerValue,
  QuestionSet,
  QuestionSets,
  QuestionType,
  ReportQuestion,
} from '@/features/people/reportTypes'
import { saveQuestionSet } from '@/features/people/services/reportService'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './Reports.module.scss'

const MAX_QUESTIONS = 10
const MAX_CHOICES = 8

const TYPE_LABELS: Record<QuestionType, string> = {
  text: 'Text',
  number: 'Number',
  yes_no: 'Yes or No',
  choice: 'List of choices',
}

const TYPE_OPTIONS = (Object.keys(TYPE_LABELS) as QuestionType[]).map(
  (value) => ({ value, label: TYPE_LABELS[value] }),
)

type Draft = Omit<ReportQuestion, 'id'> & { id?: string }

const EMPTY: Draft = { label: '', type: 'text', hint: null, choices: [] }

const setSummary = (set: QuestionSet) =>
  set.custom
    ? `Custom, ${set.questions.length} question${
        set.questions.length === 1 ? '' : 's'
      }`
    : 'Default questions'

const QuestionDrawer: React.FC<{
  open: boolean
  initial: Draft
  onClose: () => void
  onSave: (question: Draft) => void
}> = ({ open, initial, onClose, onSave }) => {
  const [draft, setDraft] = useState<Draft>(initial)
  const needsChoices = draft.type === 'choice' && draft.choices.length < 2
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={initial.label ? 'Edit question' : 'Add a question'}
      subtitle="Choose Text, Number, Yes or No, or a list of choices."
      footer={
        <div className={styles.drawerFooter}>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!draft.label.trim() || needsChoices}
            onClick={() =>
              onSave({
                ...draft,
                label: draft.label.trim(),
                hint: draft.hint?.trim() || null,
                choices: draft.type === 'choice' ? draft.choices : [],
              })
            }>
            Save question
          </Button>
        </div>
      }>
      <div className={styles.stack}>
        <TextInput
          title="Question"
          label="Question"
          name="questionLabel"
          maxLength={200}
          value={draft.label}
          onChange={(event) =>
            setDraft({ ...draft, label: event.target.value })
          }
        />
        <SegmentedControl
          label="Answer type"
          options={TYPE_OPTIONS}
          value={[draft.type]}
          onChange={([type]) =>
            type && setDraft({ ...draft, type: type as QuestionType })
          }
        />
        {draft.type === 'choice' && (
          <TagInput
            label="Choices"
            name="questionChoices"
            value={draft.choices}
            maxTags={MAX_CHOICES}
            maxLength={80}
            placeholder="Type a choice and press Enter"
            onChange={(choices) => setDraft({ ...draft, choices })}
          />
        )}
        {needsChoices && (
          <p className={styles.muted}>Add at least 2 choices.</p>
        )}
        <TextInput
          title="Hint (optional)"
          label="Hint (optional)"
          name="questionHint"
          maxLength={200}
          value={draft.hint ?? ''}
          onChange={(event) => setDraft({ ...draft, hint: event.target.value })}
        />
      </div>
    </Drawer>
  )
}

const PreviewDrawer: React.FC<{
  open: boolean
  onClose: () => void
  core: QuestionSets['core']
  questions: ReportQuestion[]
}> = ({ open, onClose, core, questions }) => {
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({})
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Preview as employee"
      subtitle="Answers here are not saved.">
      <div className={styles.stack}>
        {core.slice(0, 1).map((question) => (
          <p key={question.id} className={styles.strong}>
            {question.label}
          </p>
        ))}
        {questions.map((question) => (
          <QuestionField
            key={question.id}
            question={question}
            value={answers[question.id] ?? null}
            onChange={(value) =>
              setAnswers({ ...answers, [question.id]: value })
            }
          />
        ))}
        {core.slice(1).map((question) => (
          <p key={question.id} className={styles.strong}>
            {question.label}
          </p>
        ))}
      </div>
    </Drawer>
  )
}

const SetEditor: React.FC<{
  organizationId: string
  sets: QuestionSets
  set: QuestionSet
  onSaved: () => void
}> = ({ organizationId, sets, set, onSaved }) => {
  const [questions, setQuestions] = useState<Draft[]>(set.questions)
  const [editing, setEditing] = useState<{ index: number | null } | null>(null)
  const [previewing, setPreviewing] = useState(false)
  const [isSaving, setSaving] = useState(false)
  const isDefault = set.departmentId === null

  const save = async () => {
    setSaving(true)
    try {
      await saveQuestionSet(organizationId, set.departmentId, questions)
      notify(
        'success',
        `Saved. The questions start with reports for the week of ${formatDateOnly(
          sets.nextWeek,
        )}.`,
      )
      onSaved()
    } catch (error) {
      notify(
        'error',
        getErrorMessage(error, 'We could not save the questions.'),
      )
    } finally {
      setSaving(false)
    }
  }

  const keep = (question: Draft) => {
    if (!editing) return
    setQuestions(
      editing.index === null
        ? [...questions, question]
        : questions.map((item, index) =>
            index === editing.index ? { ...item, ...question } : item,
          ),
    )
    setEditing(null)
  }

  return (
    <PagePanel
      title={`${set.name} weekly report`}
      hint={`${
        isDefault
          ? 'Used by every department without its own questions.'
          : set.custom
          ? 'Custom for this department.'
          : 'Uses the default questions until you add some.'
      } Applies to ${set.people} ${
        set.people === 1 ? 'person' : 'people'
      }. Changes start with the week of ${formatDateOnly(sets.nextWeek)}.`}
      action={
        <div className={styles.row}>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPreviewing(true)}>
            Preview as employee
          </Button>
          <Button size="sm" loading={isSaving} onClick={() => void save()}>
            Save questions
          </Button>
        </div>
      }>
      <div className={styles.stack}>
        <div>
          <h3 className={styles.strong}>Core questions, always asked</h3>
          <ul className={styles.list}>
            {sets.core.map((question) => (
              <li key={question.id}>
                <span>{question.label}</span>
                <span className={styles.row}>
                  <span className={styles.muted}>
                    {question.id === 'workload'
                      ? 'Light, About right or Heavy'
                      : 'Text'}
                  </span>
                  <Pill tone="neutral" size="sm">
                    Locked
                  </Pill>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className={styles.strong}>Questions for {set.name}</h3>
          {questions.length === 0 ? (
            <p className={styles.muted}>
              {isDefault
                ? 'No extra questions. Staff answer the core questions only.'
                : 'No questions yet. This department uses the default questions.'}
            </p>
          ) : (
            <ul className={styles.list}>
              {questions.map((question, index) => (
                <li key={question.id ?? `new-${index}`}>
                  <span className={styles.cell}>
                    <span>{question.label}</span>
                    <span className={styles.muted}>
                      {TYPE_LABELS[question.type]}
                      {question.type === 'choice'
                        ? `: ${question.choices.join(', ')}`
                        : ''}
                    </span>
                  </span>
                  <span className={styles.row}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditing({ index })}>
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setQuestions(questions.filter((_, i) => i !== index))
                      }>
                      Remove
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <Button
            variant="outline"
            disabled={questions.length >= MAX_QUESTIONS}
            onClick={() => setEditing({ index: null })}>
            Add a question
          </Button>
          <p className={styles.muted}>
            Choose Text, Number, Yes or No, or a list of choices. Up to{' '}
            {MAX_QUESTIONS} questions.
          </p>
        </div>
      </div>
      {editing && (
        <QuestionDrawer
          open
          initial={editing.index === null ? EMPTY : questions[editing.index]!}
          onClose={() => setEditing(null)}
          onSave={keep}
        />
      )}
      <PreviewDrawer
        open={previewing}
        onClose={() => setPreviewing(false)}
        core={sets.core}
        questions={questions.map((question, index) => ({
          ...question,
          id: question.id ?? `new-${index}`,
        }))}
      />
    </PagePanel>
  )
}

/** PMS-39: HR sets extra weekly report questions for each department. */
export const ReportQuestions = () => {
  const { organizationId } = usePeopleAccess()
  const { sets, isLoading, hasError, mutate } = useQuestionSets(organizationId)
  const [selected, setSelected] = useState<string | null>(null)

  const all = sets ? [...sets.departments, sets.everyoneElse] : []
  const current =
    all.find((set) => (set.departmentId ?? 'default') === selected) ?? all[0]

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Report status', to: peoplePaths.weeklyReports },
          { label: 'Report questions' },
        ]}
      />
      <PageHero
        compact
        title="Report questions"
        lead="HR sets the weekly report questions for each department. The four core questions are the same for everyone."
      />
      {isLoading ? (
        <Spinner />
      ) : hasError || !sets || !organizationId || !current ? (
        <EmptyState
          title="We could not load the questions"
          description="Check your connection and try again."
          action={<Button onClick={() => void mutate()}>Try again</Button>}
        />
      ) : (
        <div className={styles.split}>
          <SetEditor
            key={`${current.departmentId ?? 'default'}-${
              current.updatedByName
            }-${current.questions.length}`}
            organizationId={organizationId}
            sets={sets}
            set={current}
            onSaved={() => void mutate()}
          />
          <PagePanel title="Departments">
            <ul className={styles.list}>
              {all.map((set) => {
                const key = set.departmentId ?? 'default'
                const active = set === current
                return (
                  <li key={key}>
                    <span className={styles.cell}>
                      <span className={active ? styles.strong : undefined}>
                        {set.name}
                      </span>
                      <span className={styles.muted}>
                        {set.people} {set.people === 1 ? 'person' : 'people'},{' '}
                        {setSummary(set)}
                      </span>
                    </span>
                    <Button
                      variant={active ? 'outline' : 'ghost'}
                      size="sm"
                      aria-pressed={active}
                      onClick={() => setSelected(key)}>
                      {active ? 'Editing' : 'Edit'}
                    </Button>
                  </li>
                )
              })}
            </ul>
          </PagePanel>
        </div>
      )}
    </PageShell>
  )
}
