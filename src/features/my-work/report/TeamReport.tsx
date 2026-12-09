import React, { useMemo, useState } from 'react'

import { Alert } from '@/components/feedback/Alert'
import { MultiSelect } from '@/components/forms/Select'
import { TextArea } from '@/components/forms/TextArea/TextArea'
import { PagePanel, StatCard, StatGrid } from '@/components/layout/PagePanel'
import { Button, EmptyState } from '@/components/ui'
import { Spinner } from '@/components/ui/Spinner'
import { useTeamReportForm } from '@/features/people/hooks/useReports'
import { TeamReportForm, TeamReportInput } from '@/features/people/reportTypes'
import {
  saveTeamReportDraft,
  sendTeamReport,
} from '@/features/people/services/reportService'
import { sentAtLabel, weekRange } from '@/features/people/utils/reportLabels'
import { formatTimeAgo } from '@/utils/calculateDaysFromCreation'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import styles from './Report.module.scss'

const MAX_TEXT = 5000

const startOf = (form: TeamReportForm): TeamReportInput =>
  form.draft?.content ?? {
    teamProgress: '',
    risks: '',
    decisions: '',
    recognition: [],
  }

const names = (list: string[]) => (list.length > 0 ? list.join(', ') : 'None')

/** PMS-18: the manager's own summary of the team, sent to their manager. */
export const TeamReport: React.FC<{ staffId: string }> = ({ staffId }) => {
  const { form, isLoading, hasError, mutate } = useTeamReportForm(staffId, true)
  const [input, setInput] = useState<TeamReportInput | null>(null)
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [pending, setPending] = useState<'draft' | 'send' | null>(null)
  const values = useMemo(
    () => input ?? (form ? startOf(form) : null),
    [input, form],
  )

  if (isLoading) return <Spinner />
  if (hasError || !form || !values) {
    return (
      <EmptyState
        title="Couldn't load your team report"
        description="Something went wrong on our side. Refresh the page to try again."
      />
    )
  }
  const change = (patch: Partial<TeamReportInput>) =>
    setInput({ ...values, ...patch })
  const goesTo = form.recipientName ?? 'HR'
  const lastSaved = savedAt ?? form.draft?.savedAt ?? null

  const save = async (kind: 'draft' | 'send') => {
    setPending(kind)
    try {
      if (kind === 'draft') {
        setSavedAt(
          (await saveTeamReportDraft(staffId, form.weekStart, values)).savedAt,
        )
      } else {
        await sendTeamReport(staffId, form.weekStart, values)
        setInput(null)
        await mutate()
      }
    } catch (error) {
      notify(
        'error',
        getErrorMessage(
          error,
          kind === 'draft'
            ? 'Could not save your draft.'
            : 'Your team report was not sent.',
        ),
      )
    } finally {
      setPending(null)
    }
  }

  const stats = (
    <StatGrid>
      <StatCard
        label="Reports in"
        value={`${form.stats.sent} of ${form.stats.total}`}
        caption={`Late: ${names(form.stats.late)}`}
      />
      <StatCard
        label="Average goal progress"
        value={
          form.stats.averageProgress === null
            ? 'No goals'
            : `${form.stats.averageProgress}%`
        }
      />
      <StatCard
        label="Heavy workload"
        value={String(form.stats.heavy.length)}
        caption={names(form.stats.heavy)}
      />
    </StatGrid>
  )

  if (form.report) {
    const report = form.report
    return (
      <div className={styles.stack}>
        <Alert variant="success">
          Team report sent to {report.recipientName ?? 'HR'} on{' '}
          {sentAtLabel(report.submittedAt)}.
        </Alert>
        <PagePanel
          title="Team report"
          hint={weekRange(form.weekStart, form.weekEnd)}>
          <dl className={styles.answers}>
            <div>
              <dt>Team progress</dt>
              <dd>{report.teamProgress}</dd>
            </div>
            {report.risks && (
              <div>
                <dt>Risks</dt>
                <dd>{report.risks}</dd>
              </div>
            )}
            {report.recognition.map((item) => (
              <div key={item.staffId}>
                <dt>Recognition: {item.fullName}</dt>
                <dd>{item.why}</dd>
              </div>
            ))}
            {report.decisions && (
              <div>
                <dt>Decisions needed from {report.recipientName ?? 'HR'}</dt>
                <dd>{report.decisions}</dd>
              </div>
            )}
          </dl>
        </PagePanel>
      </div>
    )
  }

  const recognised = values.recognition.map((item) => item.staffId)
  return (
    <div className={styles.stack}>
      <Alert variant="info">Your team report goes to {goesTo}.</Alert>
      <PagePanel
        title="Team report"
        hint={weekRange(form.weekStart, form.weekEnd)}
        action={
          lastSaved ? (
            <span className={styles.muted}>
              Draft saved {formatTimeAgo(lastSaved)}
            </span>
          ) : undefined
        }>
        <div className={styles.form}>
          {stats}
          <TextArea
            title="Team progress"
            name="teamProgress"
            rows={4}
            maxLength={MAX_TEXT}
            required
            value={values.teamProgress}
            onChange={(event) => change({ teamProgress: event.target.value })}
          />
          <TextArea
            title="Risks"
            name="risks"
            rows={3}
            maxLength={MAX_TEXT}
            value={values.risks}
            onChange={(event) => change({ risks: event.target.value })}
          />
          <MultiSelect
            label="Recognition"
            placeholder="Choose people to recognise"
            options={form.members.map((member) => ({
              value: member.staffId,
              label: member.fullName,
            }))}
            value={recognised}
            onChange={(ids: string[]) =>
              change({
                recognition: ids.map(
                  (id) =>
                    values.recognition.find((item) => item.staffId === id) ?? {
                      staffId: id,
                      why: '',
                    },
                ),
              })
            }
          />
          {values.recognition.map((item) => (
            <TextArea
              key={item.staffId}
              title={`Why ${
                form.members.find((m) => m.staffId === item.staffId)
                  ?.fullName ?? ''
              }`}
              name={`why-${item.staffId}`}
              rows={2}
              maxLength={500}
              value={item.why}
              onChange={(event) =>
                change({
                  recognition: values.recognition.map((entry) =>
                    entry.staffId === item.staffId
                      ? { ...entry, why: event.target.value }
                      : entry,
                  ),
                })
              }
            />
          ))}
          <TextArea
            title={`Decisions needed from ${goesTo}`}
            name="decisions"
            rows={3}
            maxLength={MAX_TEXT}
            value={values.decisions}
            onChange={(event) => change({ decisions: event.target.value })}
          />
          <p className={styles.muted}>{goesTo} and HR can read this report.</p>
          {form.canEdit && (
            <div className={styles.actions}>
              <Button
                variant="outline"
                loading={pending === 'draft'}
                onClick={() => void save('draft')}>
                Save draft
              </Button>
              <Button
                loading={pending === 'send'}
                disabled={
                  !values.teamProgress.trim() ||
                  values.recognition.some((item) => !item.why.trim())
                }
                onClick={() => void save('send')}>
                Send team report
              </Button>
            </div>
          )}
        </div>
      </PagePanel>
    </div>
  )
}
