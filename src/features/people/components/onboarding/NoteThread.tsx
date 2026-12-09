import cn from 'classnames'
import React, { useState } from 'react'

import { TextArea } from '@/components/forms/TextArea'
import { Button } from '@/components/ui'
import { Pill } from '@/components/ui/Pill'
import { SegmentedControl } from '@/components/ui/SegmentedControl'

import { NoteInput, NoteTag, PlanNote } from '../../onboardingTypes'
import { formatDateOnly } from '../../utils/formatDate'
import { NOTE_TAG_OPTIONS, NOTE_TAGS } from '../../utils/onboardingLabels'
import styles from './Onboarding.module.scss'

const MAX_NOTE = 2000

export type SaveNote = (input: NoteInput) => Promise<boolean>
export type EditNote = (noteId: string, text: string) => Promise<boolean>

interface ComposerProps {
  name: string
  label: string
  withTag: boolean
  initialText?: string
  submitLabel: string
  onSubmit: (text: string, tag: NoteTag | null) => Promise<boolean>
  onCancel: () => void
}

/** Writes a note, a reply or an edit; the hire also chooses a tag. */
export const NoteComposer: React.FC<ComposerProps> = ({
  name,
  label,
  withTag,
  initialText = '',
  submitLabel,
  onSubmit,
  onCancel,
}) => {
  const [text, setText] = useState(initialText)
  const [tag, setTag] = useState<NoteTag>('progress')
  const [error, setError] = useState<string | undefined>()
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    if (!text.trim()) {
      setError('Write the note first')
      return
    }
    setSaving(true)
    const saved = await onSubmit(text.trim(), withTag ? tag : null)
    setSaving(false)
    if (saved) onCancel()
  }

  return (
    <div className={styles.tight}>
      {withTag && (
        <SegmentedControl
          label="Note type"
          options={NOTE_TAG_OPTIONS}
          value={[tag]}
          onChange={([value]) => value && setTag(value as NoteTag)}
        />
      )}
      <TextArea
        title={label}
        name={name}
        value={text}
        maxLength={MAX_NOTE}
        error={error}
        onChange={(event) => {
          setText(event.target.value)
          setError(undefined)
        }}
      />
      <div className={styles.row}>
        <Button
          size="sm"
          variant="ink"
          loading={saving}
          onClick={() => void submit()}>
          {submitLabel}
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  )
}

const NoteItem: React.FC<{
  note: PlanNote
  isReply: boolean
  canReply: boolean
  onReply: SaveNote
  onEdit: EditNote
}> = ({ note, isReply, canReply, onReply, onEdit }) => {
  const [mode, setMode] = useState<'view' | 'edit' | 'reply'>('view')
  return (
    <div className={cn(styles.tight, isReply && styles.reply)}>
      <div className={styles.note}>
        <div className={styles.row}>
          <span className={styles.strong}>{note.authorName}</span>
          {note.tag && (
            <Pill size="sm" tone={NOTE_TAGS[note.tag].tone}>
              {NOTE_TAGS[note.tag].label}
            </Pill>
          )}
          <span className={styles.small}>
            {formatDateOnly(note.createdAt)}
            {note.editedAt ? `, edited ${formatDateOnly(note.editedAt)}` : ''}
          </span>
        </div>
        {mode === 'edit' ? (
          <NoteComposer
            name={`edit-${note.id}`}
            label="Edit your note"
            withTag={false}
            initialText={note.text}
            submitLabel="Save note"
            onSubmit={(text) => onEdit(note.id, text)}
            onCancel={() => setMode('view')}
          />
        ) : (
          <p className={styles.text}>{note.text}</p>
        )}
        {mode === 'view' && (
          <div className={styles.row}>
            {note.mine && (
              <button
                type="button"
                className={styles.linkButton}
                onClick={() => setMode('edit')}>
                Edit
              </button>
            )}
            {canReply && !isReply && (
              <button
                type="button"
                className={styles.linkButton}
                onClick={() => setMode('reply')}>
                Reply
              </button>
            )}
          </div>
        )}
      </div>
      {note.replies.map((reply) => (
        <NoteItem
          key={reply.id}
          note={reply}
          isReply
          canReply={false}
          onReply={onReply}
          onEdit={onEdit}
        />
      ))}
      {mode === 'reply' && (
        <div className={styles.reply}>
          <NoteComposer
            name={`reply-${note.id}`}
            label="Your reply"
            withTag={false}
            submitLabel="Send reply"
            onSubmit={(text) =>
              onReply({ parentId: note.id, outcomeId: note.outcomeId, text })
            }
            onCancel={() => setMode('view')}
          />
        </div>
      )}
    </div>
  )
}

interface NoteThreadProps {
  notes: PlanNote[]
  outcomeId: string | null
  /** The hire tags their notes Progress, Challenge or Need help. */
  asTalent: boolean
  readOnly?: boolean
  /** Opens the composer at once, for an "Add a note" button elsewhere on the page. */
  startOpen?: boolean
  onAdd: SaveNote
  onEdit: EditNote
}

/** ON-TRK-02/03: dated, tagged notes that are never deleted, with their replies. */
export const NoteThread: React.FC<NoteThreadProps> = ({
  notes,
  outcomeId,
  asTalent,
  readOnly = false,
  startOpen = false,
  onAdd,
  onEdit,
}) => {
  const [adding, setAdding] = useState(startOpen)
  return (
    <div className={styles.tight}>
      {notes.map((note) => (
        <NoteItem
          key={note.id}
          note={note}
          isReply={false}
          canReply={!readOnly}
          onReply={onAdd}
          onEdit={onEdit}
        />
      ))}
      {!readOnly &&
        (adding ? (
          <NoteComposer
            name={`note-${outcomeId ?? 'plan'}`}
            label="Your note"
            withTag={asTalent}
            submitLabel="Add note"
            onSubmit={(text, tag) => onAdd({ outcomeId, tag, text })}
            onCancel={() => setAdding(false)}
          />
        ) : (
          <div>
            <button
              type="button"
              className={styles.linkButton}
              onClick={() => setAdding(true)}>
              + Add a note
            </button>
          </div>
        ))}
    </div>
  )
}
