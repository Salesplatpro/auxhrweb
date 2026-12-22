import { Form } from 'formik'
import React, { useState } from 'react'
import * as Yup from 'yup'

import TextField from '@/components/forms/TextField'
import { ValidatedForm } from '@/components/forms/ValidatedForm'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button } from '@/components/ui'
import { Pill } from '@/components/ui/Pill'
import { DevelopmentChanges } from '@/features/people/components/performance/DevelopmentChanges'
import { TextAreaField } from '@/features/people/components/performance/TextAreaField'
import {
  addMyDevelopmentItem,
  MY_WORK_KEY,
  setMyDevelopmentDone,
  setMyDevelopmentProgress,
} from '@/features/people/services/peopleService'
import { DevelopmentItem, DevelopmentState } from '@/features/people/types'
import { formatDateOnly } from '@/features/people/utils/formatDate'

import styles from './MyWork.module.scss'

const STATE_LABEL: Record<DevelopmentState, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  almost_done: 'Almost done',
  done: 'Done',
}

const skillSchema = Yup.object({
  weakArea: Yup.string()
    .trim()
    .required('Name the skill')
    .max(200, 'Keep it under 200 characters'),
  yearGoal: Yup.string().trim().max(500, 'Keep it under 500 characters'),
  action: Yup.string()
    .trim()
    .required('Say how you will learn it')
    .max(1000, 'Keep it under 1000 characters'),
})

const ProgressControl: React.FC<{
  item: DevelopmentItem
  isSaving: boolean
  onSave: (progress: number) => void
}> = ({ item, isSaving, onSave }) => {
  const [value, setValue] = useState(String(item.progress))
  const parsed = Number(value)
  const isValid =
    value !== '' && Number.isInteger(parsed) && parsed >= 0 && parsed <= 100
  return (
    <span className={styles.progressEdit}>
      <input
        type="number"
        min="0"
        max="100"
        aria-label={`Percent done on ${item.weakArea}`}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <Button
        size="sm"
        variant="outline"
        loading={isSaving}
        disabled={!isValid || parsed === item.progress}
        onClick={() => onSave(parsed)}>
        Save
      </Button>
    </span>
  )
}

/** PMS-59: the person's own plan for the year, agreed with their manager. */
export const DevelopmentPlan: React.FC<{
  staffId: string
  managerName?: string | null
  items: DevelopmentItem[]
  pending: string | null
  run: <R>(
    name: string,
    action: () => Promise<R>,
    failure: string,
  ) => Promise<R | null>
  onChange: (change: (items: DevelopmentItem[]) => DevelopmentItem[]) => void
}> = ({ staffId, managerName, items, pending, run, onChange }) => {
  const [isAdding, setIsAdding] = useState(false)
  const replace = (saved: DevelopmentItem) =>
    onChange((current) =>
      current.map((item) => (item.id === saved.id ? saved : item)),
    )
  const agreed = items
    .filter((item) => item.agreedAt)
    .sort((a, b) => (b.agreedAt ?? '').localeCompare(a.agreedAt ?? ''))[0]

  const add = (values: {
    weakArea: string
    yearGoal: string
    action: string
  }) =>
    run(
      'add',
      async () => {
        const item = await addMyDevelopmentItem(staffId, {
          weakArea: values.weakArea.trim(),
          yearGoal: values.yearGoal.trim() || null,
          action: values.action.trim(),
          dueOn: null,
        })
        onChange((current) => [...current, item])
        setIsAdding(false)
      },
      'Could not add this skill.',
    )

  return (
    <PagePanel
      title="My development plan"
      hint={
        agreed?.agreedAt
          ? `Agreed with ${
              agreed.agreedByName ?? managerName ?? 'your manager'
            } on ${formatDateOnly(agreed.agreedAt)}`
          : managerName
          ? `Add the skills you want to build. ${managerName} agrees them with you.`
          : 'Add the skills you want to build. Your manager agrees them with you.'
      }
      action={
        <Button size="sm" onClick={() => setIsAdding(true)}>
          Add a skill
        </Button>
      }>
      <div className={styles.stack}>
        {isAdding && (
          <ValidatedForm
            initialValues={{ weakArea: '', yearGoal: '', action: '' }}
            validationSchema={skillSchema}
            onSubmit={add}>
            {({ isSubmitting }) => (
              <Form noValidate className={styles.stack}>
                <TextField name="weakArea" label="Skill" />
                <TextField name="yearGoal" label="Goal for the year" />
                <TextAreaField name="action" label="Learning" />
                <span className={styles.progressEdit}>
                  <Button type="submit" size="sm" loading={isSubmitting}>
                    Save
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setIsAdding(false)}>
                    Cancel
                  </Button>
                </span>
              </Form>
            )}
          </ValidatedForm>
        )}
        {items.length === 0 && !isAdding ? (
          <p className={styles.muted}>No skills in your plan yet.</p>
        ) : (
          <ul className={styles.list}>
            {items.map((item) => (
              <li key={item.id} data-done={item.status === 'done' || undefined}>
                <label className={styles.task}>
                  <input
                    type="checkbox"
                    checked={item.status === 'done'}
                    disabled={pending === item.id}
                    onChange={(event) =>
                      void run(
                        item.id,
                        async () =>
                          replace(
                            await setMyDevelopmentDone(
                              staffId,
                              item.id,
                              event.target.checked,
                            ),
                          ),
                        'Could not update this item.',
                      )
                    }
                  />
                  <span>
                    <strong>{item.weakArea}</strong>{' '}
                    <Pill
                      tone={item.state === 'done' ? 'success' : 'neutral'}
                      size="sm">
                      {STATE_LABEL[item.state]}
                    </Pill>{' '}
                    {item.waitingForManager && (
                      <Pill tone="warning" size="sm">
                        Waiting for your manager to agree
                      </Pill>
                    )}
                  </span>
                </label>
                {item.yearGoal && (
                  <span className={styles.muted}>
                    Goal for the year: {item.yearGoal}
                  </span>
                )}
                <span className={styles.muted}>Learning: {item.action}</span>
                {item.dueOn && (
                  <span className={styles.muted}>
                    Due {formatDateOnly(item.dueOn)}
                  </span>
                )}
                <span
                  className={styles.bar}
                  role="progressbar"
                  aria-valuenow={item.progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Progress on ${item.weakArea}`}>
                  <span style={{ width: `${item.progress}%` }} />
                </span>
                {item.status !== 'done' && (
                  <ProgressControl
                    key={`${item.id}:${item.version}`}
                    item={item}
                    isSaving={pending === item.id}
                    onSave={(progress) =>
                      void run(
                        item.id,
                        async () =>
                          replace(
                            await setMyDevelopmentProgress(
                              staffId,
                              item.id,
                              progress,
                            ),
                          ),
                        'Could not save your progress.',
                      )
                    }
                  />
                )}
              </li>
            ))}
          </ul>
        )}
        <DevelopmentChanges base={`${MY_WORK_KEY}/${staffId}`} items={items} />
      </div>
    </PagePanel>
  )
}
