import React, { useMemo, useState } from 'react'
import { HiCheck } from 'react-icons/hi2'

import { Alert } from '@/components/feedback/Alert'
import { TextArea } from '@/components/forms/TextArea/TextArea'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button, EmptyState } from '@/components/ui'
import { Pill } from '@/components/ui/Pill'
import { SegmentedControl } from '@/components/ui/SegmentedControl/SegmentedControl'
import { Spinner } from '@/components/ui/Spinner'
import { useReportForm } from '@/features/people/hooks/useReports'
import {
  GoalLine,
  NoReportReason,
  ReportForm,
  ReportInput,
  StaffReport as StaffReportData,
  Workload,
} from '@/features/people/reportTypes'
import { requestMyAdvice } from '@/features/people/services/peopleService'
import {
  clearNoReport,
  markNoReport,
  saveReportDraft,
  sendStaffReport,
} from '@/features/people/services/reportService'
import {
  dueFromIso,
  NO_REPORT_LABELS,
  sentAtLabel,
  valueLabel,
  weekRange,
  WORKLOAD_LABELS,
  WORKLOAD_OPTIONS,
} from '@/features/people/utils/reportLabels'
import { formatTimeAgo } from '@/utils/calculateDaysFromCreation'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import { PastReports } from './PastReports'
import { MAX_ANSWER_TEXT as MAX_TEXT, QuestionField } from './QuestionField'
import styles from './Report.module.scss'
import { WhatsappConsentPrompt } from './WhatsappConsentPrompt'

const emptyInput = (form: ReportForm): ReportInput => {
  const draft = form.draft?.content
  return {
    did: draft?.did ?? '',
    blocked: draft?.blocked ?? '',
    nextWeek: draft?.nextWeek ?? '',
    workload: draft?.workload ?? null,
    answers: draft?.answers ?? {},
    goals: form.goals.map((line) => ({
      goalId: line.goalId,
      keyResultId: line.keyResultId,
      value:
        draft?.goals.find(
          (item) =>
            item.goalId === line.goalId &&
            item.keyResultId === line.keyResultId,
        )?.value ?? line.current,
    })),
  }
}

const GoalLines: React.FC<{
  lines: GoalLine[]
  pending: ReportForm['pendingGoals']
  values: ReportInput['goals']
  onChange: (index: number, value: number) => void
}> = ({ lines, pending, values, onChange }) => (
  <fieldset className={styles.goals}>
    <legend>Progress on your goals</legend>
    {lines.length === 0 && pending.length === 0 && (
      <p className={styles.muted}>You have no approved goals yet.</p>
    )}
    {lines.map((line, index) => (
      <div
        key={`${line.goalId}-${line.keyResultId ?? 'goal'}`}
        className={styles.goalLine}>
        <span className={styles.goalName}>
          <strong>{line.title}</strong>
          {line.title !== line.goalTitle && (
            <span className={styles.muted}>{line.goalTitle}</span>
          )}
        </span>
        <span className={styles.muted}>
          Last week {valueLabel(line.lastWeek, line.unit)}
        </span>
        <span className={styles.goalInput}>
          <input
            type="number"
            aria-label={`This week on ${line.title}`}
            disabled={!line.editable}
            value={String(values[index]?.value ?? line.current)}
            onChange={(event) => onChange(index, Number(event.target.value))}
          />
          {line.unit && <span className={styles.muted}>{line.unit}</span>}
        </span>
      </div>
    ))}
    {pending.map((goal) => (
      <div key={goal.goalId} className={styles.goalLine}>
        <span className={styles.goalName}>
          <strong>{goal.title}</strong>
        </span>
        <Pill tone="neutral" size="sm">
          Not approved yet
        </Pill>
      </div>
    ))}
  </fieldset>
)

const NoReportPanel: React.FC<{
  reasons: NoReportReason[]
  isSaving: boolean
  onSave: (reason: NoReportReason, note: string | null) => void
}> = ({ reasons, isSaving, onSave }) => {
  const [reason, setReason] = useState<NoReportReason | null>(null)
  const [note, setNote] = useState('')
  const needsNote = reason === 'other' && !note.trim()
  return (
    <PagePanel
      title="Not reporting this week?"
      hint="Mark the week as no report and tell your manager why. It does not count as late.">
      <div className={styles.stack}>
        <SegmentedControl
          label="Reason"
          options={reasons.map((value) => ({
            value,
            label: NO_REPORT_LABELS[value],
          }))}
          value={reason ? [reason] : []}
          onChange={([value]) => setReason((value as NoReportReason) ?? null)}
        />
        <TextArea
          title={
            reason === 'other'
              ? 'Note for your manager'
              : 'Note for your manager (optional)'
          }
          name="noReportNote"
          rows={2}
          maxLength={500}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
        <div>
          <Button
            variant="outline"
            disabled={!reason || needsNote}
            loading={isSaving}
            onClick={() => reason && onSave(reason, note.trim() || null)}>
            Mark as no report
          </Button>
        </div>
      </div>
    </PagePanel>
  )
}

const SentReport: React.FC<{ report: StaffReportData }> = ({ report }) => (
  <div className={styles.stack}>
    <dl className={styles.answers}>
      <div>
        <dt>What did you finish this week?</dt>
        <dd>{report.did}</dd>
      </div>
      {report.blocked && (
        <div>
          <dt>Anything blocking you?</dt>
          <dd>{report.blocked}</dd>
        </div>
      )}
      {report.nextWeek && (
        <div>
          <dt>What will you do next week?</dt>
          <dd>{report.nextWeek}</dd>
        </div>
      )}
      {report.answers?.goals.map((line) => (
        <div key={`${line.goalId}-${line.keyResultId ?? 'goal'}`}>
          <dt>{line.title}</dt>
          <dd>
            {valueLabel(line.previous, line.unit)} to{' '}
            {valueLabel(line.value, line.unit)}
          </dd>
        </div>
      ))}
      {report.answers?.questions
        .filter((question) => question.answer !== null)
        .map((question) => (
          <div key={question.id}>
            <dt>{question.label}</dt>
            <dd>
              {typeof question.answer === 'boolean'
                ? question.answer
                  ? 'Yes'
                  : 'No'
                : String(question.answer)}
            </dd>
          </div>
        ))}
      {report.workload && (
        <div>
          <dt>How was your workload?</dt>
          <dd>{WORKLOAD_LABELS[report.workload]}</dd>
        </div>
      )}
    </dl>
    {report.managerNote && (
      <section className={styles.comment} aria-label="Comment on your report">
        <strong>
          Comment from {report.managerNoteByName ?? 'your manager'}
        </strong>
        <p>{report.managerNote}</p>
        {report.managerNoteAt && (
          <span className={styles.muted}>
            {sentAtLabel(report.managerNoteAt)}
          </span>
        )}
      </section>
    )}
  </div>
)

const AdviceBlock: React.FC<{
  staffId: string
  report: StaffReportData
  onChanged: () => void
}> = ({ staffId, report, onChanged }) => {
  const [isLoading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const ask = async () => {
    setLoading(true)
    setFailed(false)
    try {
      await requestMyAdvice(staffId, report.id)
      onChanged()
    } catch (error) {
      setFailed(true)
      notify(
        'error',
        getErrorMessage(error, 'Could not get advice. Please try again.'),
      )
    } finally {
      setLoading(false)
    }
  }
  if (report.advice && !isLoading) {
    return (
      <section className={styles.advice} aria-label="Advice for your week">
        <header>
          <h3>Advice for your week</h3>
          <Pill tone="warning" size="sm">
            AI suggestion
          </Pill>
        </header>
        <ol>
          {report.advice.map((tip, index) => (
            <li key={index}>{tip}</li>
          ))}
        </ol>
        <p className={styles.muted}>AI can be wrong. Use what helps you.</p>
      </section>
    )
  }
  return (
    <div className={styles.row}>
      <Button variant="gradient" loading={isLoading} onClick={() => void ask()}>
        {isLoading ? 'Thinking' : 'Get advice'}
      </Button>
      <span className={styles.muted}>
        {failed
          ? 'We could not get advice. Your report was sent. Try again.'
          : 'Get 3 to 5 tips from AI on your week.'}
      </span>
    </div>
  )
}

/** PMS-11 and its states 11b to 11d, and PMS-35 for a report with a comment. */
export const StaffReport: React.FC<{
  staffId: string
  isExecutive: boolean
  onOpenGoals: () => void
}> = ({ staffId, isExecutive, onOpenGoals }) => {
  const { form, isLoading, hasError, mutate } = useReportForm(staffId)
  const [input, setInput] = useState<ReportInput | null>(null)
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [pending, setPending] = useState<'draft' | 'send' | 'absence' | null>(
    null,
  )
  const [sendError, setSendError] = useState<string | null>(null)
  const [reading, setReading] = useState(false)

  const values = useMemo(
    () => input ?? (form ? emptyInput(form) : null),
    [input, form],
  )

  if (isLoading) return <Spinner />
  if (hasError || !form || !values) {
    return (
      <EmptyState
        title="Couldn't load your report"
        description="Something went wrong on our side. Refresh the page to try again."
      />
    )
  }

  const change = (patch: Partial<ReportInput>) =>
    setInput({ ...values, ...patch })
  const lastSaved = savedAt ?? form.draft?.savedAt ?? null
  const stale = form.goals.filter(
    (line, index) =>
      line.editable &&
      !line.updatedThisWeek &&
      values.goals[index]?.value === line.current,
  )
  const goesTo = form.recipientName ?? 'HR'

  const saveDraft = async () => {
    setPending('draft')
    try {
      const result = await saveReportDraft(staffId, form.weekStart, values)
      setSavedAt(result.savedAt)
    } catch (error) {
      notify('error', getErrorMessage(error, 'Could not save your draft.'))
    } finally {
      setPending(null)
    }
  }

  const send = async () => {
    setPending('send')
    setSendError(null)
    try {
      await sendStaffReport(staffId, form.weekStart, values)
      setInput(null)
      await mutate()
    } catch (error) {
      setSendError(
        getErrorMessage(
          error,
          'Your report was not sent. Check your connection and try again.',
        ),
      )
    } finally {
      setPending(null)
    }
  }

  const absence = async (action: () => Promise<unknown>, failure: string) => {
    setPending('absence')
    try {
      await action()
      await mutate()
    } catch (error) {
      notify('error', getErrorMessage(error, failure))
    } finally {
      setPending(null)
    }
  }

  const header = (
    <Alert variant="info">
      Reports are due on {dueFromIso(form.dueAt)}. Your report goes to {goesTo}.
    </Alert>
  )

  if (form.report && !reading) {
    return (
      <div className={styles.stack}>
        <WhatsappConsentPrompt staffId={staffId} />
        <section className={styles.sent} aria-label="Report sent">
          <span className={styles.tick} aria-hidden>
            <HiCheck />
          </span>
          <h2>Report sent</h2>
          <p>
            Sent to {form.report.recipientName ?? 'HR'} on{' '}
            {sentAtLabel(form.report.submittedAt)}
            {form.report.isLate ? ', after the cut-off' : ''}.
          </p>
          <p className={styles.muted}>
            You can read it again, but you cannot change it.
          </p>
          <div className={styles.row}>
            <Button onClick={() => setReading(true)}>View my report</Button>
            <Button variant="outline" onClick={onOpenGoals}>
              Back to my goals
            </Button>
          </div>
        </section>
        {form.report.managerNote && <SentReport report={form.report} />}
        {!isExecutive && (
          <AdviceBlock
            staffId={staffId}
            report={form.report}
            onChanged={() => void mutate()}
          />
        )}
        <PastReports staffId={staffId} currentWeek={form.weekStart} />
      </div>
    )
  }

  if (form.report) {
    return (
      <div className={styles.stack}>
        <PagePanel
          title="Your report"
          hint={`${weekRange(form.weekStart, form.weekEnd)}. Sent ${sentAtLabel(
            form.report.submittedAt,
          )}.`}
          action={
            <Button
              size="sm"
              variant="outline"
              onClick={() => setReading(false)}>
              Back
            </Button>
          }>
          <SentReport report={form.report} />
        </PagePanel>
      </div>
    )
  }

  if (form.absence) {
    return (
      <div className={styles.stack}>
        {header}
        <PagePanel
          title="No report this week"
          hint={weekRange(form.weekStart, form.weekEnd)}>
          <div className={styles.stack}>
            <p>
              You marked this week as{' '}
              {NO_REPORT_LABELS[form.absence.reason].toLowerCase()}. It does not
              count as late.
            </p>
            {form.absence.note && (
              <p className={styles.muted}>{form.absence.note}</p>
            )}
            {form.canEdit && (
              <div>
                <Button
                  variant="outline"
                  loading={pending === 'absence'}
                  onClick={() =>
                    void absence(
                      () => clearNoReport(staffId, form.weekStart),
                      'Could not remove the mark.',
                    )
                  }>
                  Write a report instead
                </Button>
              </div>
            )}
          </div>
        </PagePanel>
        <PastReports staffId={staffId} currentWeek={form.weekStart} />
      </div>
    )
  }

  return (
    <div className={styles.stack}>
      <WhatsappConsentPrompt staffId={staffId} />
      {header}
      {sendError && (
        <Alert variant="error" title="Your report was not sent">
          {sendError} What you wrote is still here.
        </Alert>
      )}
      {stale.length > 0 && (
        <Alert variant="warning">
          {stale.map((line) => line.title).join(', ')}{' '}
          {stale.length === 1 ? 'has' : 'have'} no update this week. You can
          still send your report.
        </Alert>
      )}
      <PagePanel
        title="This week's report"
        hint={weekRange(form.weekStart, form.weekEnd)}
        action={
          lastSaved ? (
            <span className={styles.muted}>
              Draft saved {formatTimeAgo(lastSaved)}
            </span>
          ) : undefined
        }>
        <div className={styles.form}>
          <TextArea
            title="What did you finish this week?"
            name="did"
            rows={4}
            maxLength={MAX_TEXT}
            required
            value={values.did}
            onChange={(event) => change({ did: event.target.value })}
          />
          <GoalLines
            lines={form.goals}
            pending={form.pendingGoals}
            values={values.goals}
            onChange={(index, value) =>
              change({
                goals: values.goals.map((line, i) =>
                  i === index ? { ...line, value } : line,
                ),
              })
            }
          />
          {form.questions.length > 0 && (
            <p className={styles.muted}>
              These questions are set by HR for your department.
            </p>
          )}
          {form.questions.map((question) => (
            <QuestionField
              key={question.id}
              question={question}
              value={values.answers[question.id] ?? null}
              onChange={(value) =>
                change({ answers: { ...values.answers, [question.id]: value } })
              }
            />
          ))}
          <TextArea
            title="Anything blocking you?"
            name="blocked"
            rows={3}
            maxLength={MAX_TEXT}
            value={values.blocked}
            onChange={(event) => change({ blocked: event.target.value })}
          />
          <TextArea
            title="What will you do next week?"
            name="nextWeek"
            rows={3}
            maxLength={MAX_TEXT}
            value={values.nextWeek}
            onChange={(event) => change({ nextWeek: event.target.value })}
          />
          <SegmentedControl
            label="How was your workload?"
            options={WORKLOAD_OPTIONS}
            value={values.workload ? [values.workload] : []}
            onChange={([value]) =>
              change({ workload: (value as Workload) ?? null })
            }
          />
          <p className={styles.muted}>
            Your manager and HR can read this report.
          </p>
          {form.canEdit && (
            <div className={styles.actions}>
              <Button
                variant="outline"
                loading={pending === 'draft'}
                onClick={() => void saveDraft()}>
                Save draft
              </Button>
              <Button
                loading={pending === 'send'}
                disabled={!values.did.trim() || !values.workload}
                onClick={() => void send()}>
                Send report
              </Button>
            </div>
          )}
        </div>
      </PagePanel>
      {form.canEdit && form.noReport.allowed && (
        <NoReportPanel
          reasons={form.noReport.reasons}
          isSaving={pending === 'absence'}
          onSave={(reason, note) =>
            void absence(
              () => markNoReport(staffId, form.weekStart, { reason, note }),
              'Could not mark this week.',
            )
          }
        />
      )}
      <PastReports staffId={staffId} currentWeek={form.weekStart} />
    </div>
  )
}
