import React, { useState } from 'react'

import { TextInput } from '@/components/forms/TextInput'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { useLeave } from '@/features/people/hooks/useLeave'
import { formatDateOnly } from '@/features/people/utils/formatDate'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './DetailsTab.module.scss'

export const LeavePanel: React.FC<{
  organizationId: string
  staffId: string
  isEnded: boolean
}> = ({ organizationId, staffId, isEnded }) => {
  const { leave, isLoading, hasError, add, remove } = useLeave(
    organizationId,
    staffId,
  )
  const [startsOn, setStartsOn] = useState('')
  const [endsOn, setEndsOn] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const run = async (work: () => Promise<void>, failed: string) => {
    setIsSaving(true)
    try {
      await work()
      return true
    } catch (err) {
      notify('error', getErrorMessage(err, failed))
      return false
    } finally {
      setIsSaving(false)
    }
  }

  const submit = async () => {
    const saved = await run(
      () => add({ startsOn, endsOn }),
      'Could not add this leave',
    )
    if (saved) {
      setStartsOn('')
      setEndsOn('')
    }
  }

  return (
    <PagePanel
      title="Leave"
      hint="Approved leave only. The capacity forecast uses it to see who is away.">
      {isLoading ? (
        <Spinner />
      ) : hasError ? (
        <p>Couldn&apos;t load this. Refresh the page to try again.</p>
      ) : (
        <>
          {leave.length === 0 ? (
            <p className={styles.muted}>No leave recorded.</p>
          ) : (
            <ul className={styles.assignees}>
              {leave.map((period) => (
                <li key={period.id}>
                  <span>
                    {formatDateOnly(period.startsOn)} to{' '}
                    {formatDateOnly(period.endsOn)}
                    <span className={styles.muted}>
                      {' '}
                      · {period.days} {period.days === 1 ? 'day' : 'days'}
                    </span>
                  </span>
                  <Button
                    size="sm"
                    type="button"
                    variant="outline"
                    disabled={isSaving}
                    onClick={() =>
                      void run(
                        () => remove(period.id),
                        'Could not remove this leave',
                      )
                    }>
                    Remove
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {!isEnded && (
            <div className={styles.assignRow}>
              <TextInput
                title="First day"
                name="leaveStartsOn"
                label="First day"
                type="date"
                value={startsOn}
                onChange={(event) => setStartsOn(event.target.value)}
              />
              <TextInput
                title="Last day"
                name="leaveEndsOn"
                label="Last day"
                type="date"
                value={endsOn}
                onChange={(event) => setEndsOn(event.target.value)}
              />
              <Button
                size="sm"
                type="button"
                disabled={isSaving || !startsOn || !endsOn}
                onClick={() => void submit()}>
                Add leave
              </Button>
            </div>
          )}
        </>
      )}
    </PagePanel>
  )
}
