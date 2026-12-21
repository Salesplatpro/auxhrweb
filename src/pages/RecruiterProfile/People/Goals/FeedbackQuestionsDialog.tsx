import React, { useEffect, useState } from 'react'
import { Modal } from 'react-responsive-modal'
import useSWR from 'swr'

import { TextInput } from '@/components/forms/TextInput'
import { Button } from '@/components/ui'
import {
  feedbackQuestionsKey,
  fetchFeedbackQuestions,
  saveFeedbackQuestions,
} from '@/features/people/services/reviewService'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './FeedbackQuestionsDialog.module.scss'

const MAX_QUESTIONS = 6
const MAX_LENGTH = 120

type Draft = Array<{ key: string | null; label: string }>

/** PM-FB-01: HR picks the questions every manager scores in monthly feedback. */
export const FeedbackQuestionsDialog: React.FC<{
  organizationId: string
  open: boolean
  onClose: () => void
}> = ({ organizationId, open, onClose }) => {
  const key = open ? feedbackQuestionsKey(organizationId) : null
  const { data, mutate } = useSWR(key, fetchFeedbackQuestions)
  const [draft, setDraft] = useState<Draft>([])
  const [newLabel, setNewLabel] = useState('')
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (data) setDraft(data.questions)
  }, [data])
  const duplicate = draft.some(
    (item) => item.label.toLowerCase() === newLabel.trim().toLowerCase(),
  )

  const save = async () => {
    setSaving(true)
    try {
      await mutate(
        await saveFeedbackQuestions(
          feedbackQuestionsKey(organizationId),
          draft,
        ),
        { revalidate: false },
      )
      notify('success', 'Feedback questions saved.')
      onClose()
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not save the questions.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      center
      classNames={{ overlay: 'dashboard-modal-overlay' }}>
      <div className={styles.modal}>
        <div>
          <h3 className={styles.title}>Monthly feedback questions</h3>
          <p className={styles.subtitle}>
            Managers score each one from 1 to 5 every month. A question you
            remove stays on feedback already sent.
          </p>
        </div>
        <ul className={styles.list} aria-label="Questions">
          {draft.map((item, index) => (
            <li key={item.key ?? `new-${index}`} className={styles.item}>
              <span>{item.label}</span>
              <Button
                variant="outline"
                size="sm"
                disabled={draft.length === 1}
                onClick={() =>
                  setDraft(draft.filter((_, position) => position !== index))
                }>
                Remove
              </Button>
            </li>
          ))}
        </ul>
        {draft.length < MAX_QUESTIONS && (
          <div className={styles.add}>
            <TextInput
              title="New question"
              label="New question"
              name="newQuestion"
              maxLength={MAX_LENGTH}
              value={newLabel}
              onChange={(event) => setNewLabel(event.target.value)}
            />
            <Button
              variant="outline"
              disabled={!newLabel.trim() || duplicate}
              onClick={() => {
                setDraft([...draft, { key: null, label: newLabel.trim() }])
                setNewLabel('')
              }}>
              Add
            </Button>
          </div>
        )}
        <div className={styles.actions}>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={saving}
            disabled={!data || draft.length === 0}
            onClick={() => void save()}>
            Save questions
          </Button>
        </div>
      </div>
    </Modal>
  )
}
