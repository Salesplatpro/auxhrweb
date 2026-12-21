import React, { useState } from 'react'

import { Alert } from '@/components/feedback/Alert'
import { TextArea } from '@/components/forms/TextArea'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { Spinner } from '@/components/ui/Spinner'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { useReminderTexts } from '@/features/people/hooks/useReports'
import { peoplePaths } from '@/features/people/paths'
import { ReminderTexts as Texts } from '@/features/people/reportTypes'
import { saveReminderText } from '@/features/people/services/reportService'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './Reports.module.scss'

const MAX_LENGTH = 500

const TextForm: React.FC<{
  organizationId: string
  departmentId: string | null
  label: string
  saved: string | null
  placeholder: string
  onSaved: (texts: Texts) => void
}> = ({ organizationId, departmentId, label, saved, placeholder, onSaved }) => {
  const [text, setText] = useState(saved ?? '')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    setSaving(true)
    try {
      onSaved(
        await saveReminderText(
          organizationId,
          departmentId,
          text.trim() || null,
        ),
      )
      notify(
        'success',
        text.trim() ? 'Reminder text saved.' : 'Reminder text removed.',
      )
    } catch (error) {
      notify(
        'error',
        getErrorMessage(error, 'Could not save the reminder text.'),
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={styles.stack}>
      <TextArea
        title={label}
        name={`reminder-${departmentId ?? 'default'}`}
        rows={3}
        maxLength={MAX_LENGTH}
        placeholder={placeholder}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <div>
        <Button
          variant="outline"
          size="sm"
          loading={saving}
          disabled={text.trim() === (saved ?? '')}
          onClick={() => void save()}>
          Save
        </Button>
      </div>
    </div>
  )
}

/** The opening line of the weekly report reminder email, for the company and each department. */
export const ReminderTexts = () => {
  const { organizationId } = usePeopleAccess()
  const { texts, isLoading, hasError, mutate } =
    useReminderTexts(organizationId)
  const saved = (next: Texts) => void mutate(next, { revalidate: false })

  return (
    <PageShell>
      <Breadcrumb
        items={[
          { label: 'Reminder channels', to: peoplePaths.reminderChannels },
          { label: 'Reminder text' },
        ]}
      />
      <PageHero
        compact
        title="Reminder text"
        lead="Write the first line of the weekly report reminder email. A department without its own text gets the company's."
      />
      {isLoading ? (
        <Spinner />
      ) : hasError || !texts || !organizationId ? (
        <EmptyState
          title="We could not load the reminder text"
          description="Check your connection and try again."
          action={<Button onClick={() => void mutate()}>Try again</Button>}
        />
      ) : (
        <div className={styles.stack}>
          <Alert variant="info">
            Use {'{name}'}, {'{week}'} and {'{due}'} for the person&apos;s first
            name, the week and when the report is due. WhatsApp reminders keep
            the message Meta approved, so this text changes the email only.
          </Alert>
          <PagePanel
            title="Whole company"
            hint="Leave it blank to use the standard line.">
            <TextForm
              organizationId={organizationId}
              departmentId={null}
              label="Company reminder"
              saved={texts.company}
              placeholder={texts.defaultText}
              onSaved={saved}
            />
          </PagePanel>
          {texts.departments.length > 0 && (
            <PagePanel
              title="Departments"
              hint="Leave one blank to use the company's text.">
              <div className={styles.stack}>
                {texts.departments.map((department) => (
                  <TextForm
                    key={department.id}
                    organizationId={organizationId}
                    departmentId={department.id}
                    label={department.name}
                    saved={department.text}
                    placeholder={texts.company ?? texts.defaultText}
                    onSaved={saved}
                  />
                ))}
              </div>
            </PagePanel>
          )}
        </div>
      )}
    </PageShell>
  )
}
