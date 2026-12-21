import React, { useEffect, useState } from 'react'
import useSWR from 'swr'

import { CheckBox } from '@/components/forms/CheckBox'
import { Select } from '@/components/forms/Select'
import { TextArea } from '@/components/forms/TextArea'
import { TextInput } from '@/components/forms/TextInput'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button, EmptyState } from '@/components/ui'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import {
  formatDateOnly,
  todayDateOnly,
} from '@/features/people/utils/formatDate'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './OneToOnes.module.scss'
import {
  ActionOwner,
  fetchOneToOne,
  fetchOneToOneList,
  OneToOne,
  oneToOneKey,
  oneToOneListKey,
  saveOneToOne,
  scheduleOneToOne,
} from './oneToOneService'

const MINUTES = [15, 30, 45, 60]
const MAX_ITEM = 300
const MAX_NOTES = 5000

type Draft = Pick<OneToOne, 'agenda' | 'notes' | 'actions'>

const draftOf = (meeting: OneToOne): Draft => ({
  agenda: meeting.agenda,
  notes: meeting.notes,
  actions: meeting.actions,
})

const Meeting: React.FC<{
  myStaffId: string
  meeting: OneToOne
  onSaved: (meeting: OneToOne) => void
}> = ({ myStaffId, meeting, onSaved }) => {
  const [draft, setDraft] = useState<Draft>(draftOf(meeting))
  const [newItem, setNewItem] = useState('')
  const [newAction, setNewAction] = useState({
    text: '',
    owner: 'report' as ActionOwner,
    dueOn: '',
  })
  const [saving, setSaving] = useState(false)
  useEffect(() => setDraft(draftOf(meeting)), [meeting])
  const other =
    meeting.role === 'manager' ? meeting.reportName : meeting.managerName
  const otherFirst = other.split(' ')[0]
  const ownerName = (owner: ActionOwner) =>
    (owner === 'manager' ? meeting.managerName : meeting.reportName).split(
      ' ',
    )[0]

  const save = async () => {
    setSaving(true)
    try {
      onSaved(
        await saveOneToOne(myStaffId, meeting.id, {
          ...draft,
          version: meeting.version,
        }),
      )
      notify('success', 'One-to-one saved.')
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not save the one-to-one.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PagePanel
        title="Agenda"
        hint={`${formatDateOnly(meeting.heldOn)}, ${meeting.minutes} minutes`}>
        <ul className={styles.list}>
          {draft.agenda.map((item, index) => (
            <li key={item.id ?? `new-${index}`}>
              <CheckBox
                name={`agenda-${index}`}
                label={item.text}
                checked={item.done}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    agenda: draft.agenda.map((row, i) =>
                      i === index
                        ? { ...row, done: event.target.checked }
                        : row,
                    ),
                  })
                }
              />
            </li>
          ))}
        </ul>
        <div className={styles.add}>
          <TextInput
            title="Add to the agenda"
            label="Add to the agenda"
            name="agendaItem"
            maxLength={MAX_ITEM}
            value={newItem}
            onChange={(event) => setNewItem(event.target.value)}
          />
          <Button
            variant="outline"
            disabled={!newItem.trim()}
            onClick={() => {
              setDraft({
                ...draft,
                agenda: [
                  ...draft.agenda,
                  { id: null, text: newItem.trim(), done: false },
                ],
              })
              setNewItem('')
            }}>
            Add
          </Button>
        </div>
      </PagePanel>

      <PagePanel
        title="Notes"
        hint={`Only you and ${otherFirst} can see these.`}>
        <TextArea
          title="Notes"
          name="notes"
          rows={5}
          maxLength={MAX_NOTES}
          value={draft.notes}
          onChange={(event) =>
            setDraft({ ...draft, notes: event.target.value })
          }
        />
      </PagePanel>

      <PagePanel title="Actions">
        {draft.actions.length === 0 ? (
          <p className={styles.muted}>No actions yet.</p>
        ) : (
          <ul className={styles.list}>
            {draft.actions.map((action, index) => (
              <li key={action.id ?? `new-${index}`} className={styles.action}>
                <CheckBox
                  name={`action-${index}`}
                  label={action.text}
                  checked={action.done}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      actions: draft.actions.map((row, i) =>
                        i === index
                          ? { ...row, done: event.target.checked }
                          : row,
                      ),
                    })
                  }
                />
                <span className={styles.muted}>
                  {ownerName(action.owner)}
                  {action.dueOn ? `, ${formatDateOnly(action.dueOn)}` : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className={styles.actionForm}>
          <TextInput
            title="New action"
            label="New action"
            name="actionText"
            maxLength={MAX_ITEM}
            value={newAction.text}
            onChange={(event) =>
              setNewAction({ ...newAction, text: event.target.value })
            }
          />
          <Select
            label="Owner"
            name="actionOwner"
            value={newAction.owner}
            options={[
              { value: 'report', label: meeting.reportName },
              { value: 'manager', label: meeting.managerName },
            ]}
            onChange={(owner) =>
              setNewAction({ ...newAction, owner: owner as ActionOwner })
            }
          />
          <TextInput
            title="Due"
            label="Due"
            name="actionDue"
            type="date"
            value={newAction.dueOn}
            onChange={(event) =>
              setNewAction({ ...newAction, dueOn: event.target.value })
            }
          />
          <Button
            variant="outline"
            disabled={!newAction.text.trim()}
            onClick={() => {
              setDraft({
                ...draft,
                actions: [
                  ...draft.actions,
                  {
                    id: null,
                    text: newAction.text.trim(),
                    owner: newAction.owner,
                    dueOn: newAction.dueOn || null,
                    done: false,
                  },
                ],
              })
              setNewAction({ ...newAction, text: '', dueOn: '' })
            }}>
            Add action
          </Button>
        </div>
      </PagePanel>

      <div className={styles.footer}>
        <Pill tone="neutral" size="sm">
          Private: HR cannot read one-to-one notes
        </Pill>
        <Button loading={saving} onClick={() => void save()}>
          Save
        </Button>
      </div>
    </>
  )
}

const Schedule: React.FC<{
  myStaffId: string
  reportStaffId: string
  onScheduled: (meeting: OneToOne) => void
}> = ({ myStaffId, reportStaffId, onScheduled }) => {
  const [heldOn, setHeldOn] = useState(todayDateOnly())
  const [minutes, setMinutes] = useState('30')
  const [saving, setSaving] = useState(false)

  const schedule = async () => {
    setSaving(true)
    try {
      onScheduled(
        await scheduleOneToOne(myStaffId, {
          reportStaffId,
          heldOn,
          minutes: Number(minutes),
        }),
      )
      notify('success', 'One-to-one scheduled.')
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not schedule it.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={styles.schedule}>
      <TextInput
        title="Date"
        label="Date"
        name="heldOn"
        type="date"
        value={heldOn}
        onChange={(event) => setHeldOn(event.target.value)}
      />
      <Select
        label="Length"
        name="minutes"
        value={minutes}
        options={MINUTES.map((value) => ({
          value: String(value),
          label: `${value} minutes`,
        }))}
        onChange={(value) => setMinutes(value)}
      />
      <Button
        loading={saving}
        disabled={!heldOn}
        onClick={() => void schedule()}>
        Schedule next
      </Button>
    </div>
  )
}

/** PMS-49: one-to-ones between me and one person, newest open, the rest under "Past". */
export const OneToOnes: React.FC<{
  myStaffId: string
  otherStaffId: string
  onBack: () => void
}> = ({ myStaffId, otherStaffId, onBack }) => {
  const listKey = oneToOneListKey(myStaffId, otherStaffId)
  const {
    data: list,
    error,
    mutate: refreshList,
  } = useSWR(listKey, fetchOneToOneList)
  const [openId, setOpenId] = useState<string | null>(null)
  const shownId = openId ?? list?.items[0]?.id ?? null
  const { data: meeting, mutate } = useSWR(
    shownId ? oneToOneKey(myStaffId, shownId) : null,
    fetchOneToOne,
    { revalidateOnFocus: false },
  )
  const backButton = (
    <div>
      <Button variant="outline" onClick={onBack}>
        Back
      </Button>
    </div>
  )

  if (error) {
    return (
      <div className={styles.stack}>
        <EmptyState
          title="Couldn't load these one-to-ones"
          description={getErrorMessage(error, 'Refresh the page to try again.')}
        />
        {backButton}
      </div>
    )
  }
  if (!list) return <Spinner />

  return (
    <div className={styles.stack}>
      <PagePanel
        title={`One-to-one with ${list.with.fullName}`}
        hint={
          list.items.length === 0
            ? 'No one-to-ones yet.'
            : `${list.items.length} so far.`
        }>
        {list.canSchedule && (
          <Schedule
            myStaffId={myStaffId}
            reportStaffId={otherStaffId}
            onScheduled={(created) => {
              void mutate(created, { revalidate: false })
              setOpenId(created.id)
              void refreshList()
            }}
          />
        )}
      </PagePanel>
      {shownId && !meeting && <Spinner />}
      {meeting && (
        <Meeting
          myStaffId={myStaffId}
          meeting={meeting}
          onSaved={(saved) => void mutate(saved, { revalidate: false })}
        />
      )}
      {list.items.length > 1 && (
        <PagePanel title="Past one-to-ones">
          <ul className={styles.list}>
            {list.items
              .filter((item) => item.id !== shownId)
              .map((item) => (
                <li key={item.id} className={styles.action}>
                  <span>{formatDateOnly(item.heldOn)}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setOpenId(item.id)}>
                    Open
                  </Button>
                </li>
              ))}
          </ul>
        </PagePanel>
      )}
      {backButton}
    </div>
  )
}
