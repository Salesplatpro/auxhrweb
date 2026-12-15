import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { Alert } from '@/components/feedback/Alert'
import { CheckBox } from '@/components/forms/CheckBox'
import { Select } from '@/components/forms/Select'
import { TextArea } from '@/components/forms/TextArea'
import { TextInput } from '@/components/forms/TextInput'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { PageShell } from '@/components/layout/PageShell'
import { Button, EmptyState } from '@/components/ui'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { Pill } from '@/components/ui/Pill'
import { Spinner } from '@/components/ui/Spinner'
import styles from '@/features/people/components/onboarding/Onboarding.module.scss'
import { useRecordCheck } from '@/features/people/hooks/useOnboarding'
import { usePeopleAccess } from '@/features/people/hooks/usePeopleAccess'
import { useStaffActions } from '@/features/people/hooks/useStaffActions'
import { useStaffMember } from '@/features/people/hooks/useStaffData'
import { RecordCheck } from '@/features/people/onboardingTypes'
import { peoplePaths } from '@/features/people/paths'
import { previewClosingSummary } from '@/features/people/services/onboardingService'
import { END_REASONS, EndReason } from '@/features/people/types'
import {
  formatDateOnly,
  todayDateOnly,
} from '@/features/people/utils/formatDate'
import { plural } from '@/features/people/utils/ladder'
import { firstNameOf } from '@/features/people/utils/nameParts'
import {
  ONBOARDING_END_REASONS,
  RATING,
  RESULT,
} from '@/features/people/utils/onboardingLabels'

const MAX_NOTE = 2000

const reviewsLine = (record: RecordCheck) =>
  record.reviews.length === 0
    ? 'None yet.'
    : `${record.reviews
        .map(
          (review) =>
            `Day ${review.day}${
              review.rating
                ? ` ${RATING[review.rating].label.toLowerCase()}`
                : ''
            }`,
        )
        .join(', ')}.`

const RecordPanel: React.FC<{ record: RecordCheck; first: string }> = ({
  record,
  first,
}) => (
  <PagePanel
    title="Record check"
    action={
      record.notMet > 0 ? (
        <Pill size="sm" tone="danger">
          {plural(record.notMet, 'outcome')} not met
        </Pill>
      ) : undefined
    }>
    <div className={styles.stack}>
      {record.warnings.map((warning) => (
        <Alert key={warning.key} variant="warning">
          {warning.text}
        </Alert>
      ))}
      <dl className={styles.facts}>
        <div>
          <dt>Plan versions</dt>
          <dd>
            {record.planVersion}.
            {record.latestVersionConfirmedAt
              ? ` Version ${
                  record.planVersion
                } confirmed by ${first} on ${formatDateOnly(
                  record.latestVersionConfirmedAt,
                )}.`
              : ` Version ${record.planVersion} is not confirmed yet.`}
          </dd>
        </div>
        <div>
          <dt>Outcomes confirmed by {first}</dt>
          <dd>
            {record.confirmed} of {record.outcomes}
          </dd>
        </div>
        <div>
          <dt>Reviews written</dt>
          <dd>{reviewsLine(record)}</dd>
        </div>
        <div>
          <dt>Questions from {first} still open</dt>
          <dd>{record.openQuestions}</dd>
        </div>
        <div>
          <dt>Notes from {first}</dt>
          <dd>
            {record.notes.total}
            {record.notes.challenges > 0
              ? `, including ${plural(record.notes.challenges, 'challenge')}`
              : ''}
            .
            {record.notes.latestChallenge
              ? ` Latest challenge: ${record.notes.latestChallenge}`
              : ''}
          </dd>
        </div>
      </dl>
    </div>
  </PagePanel>
)

/** N7: the record HR reads before ending a hire inside their first 90 days. */
export const EndEmploymentRecord = () => {
  const { staffId = '' } = useParams()
  const navigate = useNavigate()
  const { organizationId } = usePeopleAccess()
  const { staff } = useStaffMember(organizationId, staffId)
  const { record, isLoading, hasError } = useRecordCheck(
    organizationId,
    staffId,
  )
  const { endEmployment, isSaving } = useStaffActions(organizationId)
  const [reason, setReason] = useState<EndReason | ''>('')
  const [endDate, setEndDate] = useState(todayDateOnly())
  const [unmet, setUnmet] = useState<string[]>([])
  const [note, setNote] = useState('')
  const [summary, setSummary] = useState<string | null>(null)

  const employeePath = peoplePaths.employee(staffId)
  const notMetChosen = reason === 'outcomes_not_met'
  const confirmedOutcomes =
    record?.outcomeRecords.filter((outcome) => outcome.confirmedAt) ?? []

  useEffect(() => {
    if (!organizationId || !record?.reasonRequired || !reason || !endDate) {
      setSummary(null)
      return
    }
    const timer = setTimeout(() => {
      previewClosingSummary(organizationId, staffId, {
        endDate,
        reason,
        unmetOutcomeIds: notMetChosen ? unmet : [],
      })
        .then(setSummary)
        .catch(() => setSummary(null))
    }, 400)
    return () => clearTimeout(timer)
  }, [organizationId, staffId, record, reason, endDate, unmet, notMetChosen])

  if (isLoading || !staff) return <Spinner />
  if (hasError || !record) {
    return (
      <PageShell>
        <EmptyState
          title="We could not load the record"
          description="Check your connection and try again."
        />
      </PageShell>
    )
  }

  const first = firstNameOf(record.staffName)
  const reasons = record.reasonRequired ? ONBOARDING_END_REASONS : END_REASONS
  const blocked =
    (record.reasonRequired && !reason) ||
    (notMetChosen && unmet.length === 0) ||
    !endDate ||
    endDate < staff.startDate

  const end = async () => {
    const ended = await endEmployment(staffId, endDate, reason || null, {
      unmetOutcomeIds: notMetChosen ? unmet : [],
      note: note.trim() || null,
    })
    if (ended) navigate(employeePath)
  }

  return (
    <PageShell wide>
      <Breadcrumb
        items={[
          { label: 'People', to: peoplePaths.employees },
          { label: 'Employees', to: peoplePaths.employees },
          { label: record.staffName, to: employeePath },
          { label: 'End employment' },
        ]}
      />
      <PageHero
        compact
        title={`End employment for ${record.staffName}`}
        lead={
          record.applies
            ? `${first} is on day ${record.day} of ${record.lengthDays}. Please read the record before you continue.`
            : `${first} is past the first ${record.lengthDays} days.`
        }
      />
      <div className={styles.split}>
        <div className={styles.stack}>
          {record.applies && <RecordPanel record={record} first={first} />}
          <PagePanel title="Reason for ending">
            <div className={styles.stack}>
              <div className={styles.fields}>
                <Select
                  label={
                    record.reasonRequired
                      ? 'Main reason'
                      : 'Main reason (optional)'
                  }
                  name="endReason"
                  placeholder="Choose a reason"
                  options={reasons}
                  value={reason}
                  required={record.reasonRequired}
                  onChange={(value) => setReason(value as EndReason)}
                />
                <TextInput
                  title="Last working day"
                  name="endDate"
                  label="Last working day"
                  type="date"
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                />
              </div>
              {notMetChosen && (
                <div className={styles.tight}>
                  <p className={styles.strong}>
                    Which confirmed outcome was not met?
                  </p>
                  {confirmedOutcomes.length === 0 ? (
                    <p className={styles.muted}>
                      {first} has not confirmed any outcome, so none can be
                      recorded as not met.
                    </p>
                  ) : (
                    confirmedOutcomes.map((outcome) => (
                      <div key={outcome.outcomeId} className={styles.tight}>
                        <CheckBox
                          name="unmet"
                          value={outcome.outcomeId}
                          label={outcome.title}
                          checked={unmet.includes(outcome.outcomeId)}
                          onChange={(event) =>
                            setUnmet((list) =>
                              event.target.checked
                                ? [...list, outcome.outcomeId]
                                : list.filter((id) => id !== outcome.outcomeId),
                            )
                          }
                        />
                        <p className={styles.small}>
                          Day {outcome.dueDay} outcome. {first} confirmed it on{' '}
                          {formatDateOnly(outcome.confirmedAt)}.
                          {outcome.lastResult
                            ? ` Rated ${RESULT[
                                outcome.lastResult.result
                              ].label.toLowerCase()} on ${formatDateOnly(
                                outcome.lastResult.sharedAt,
                              )}.`
                            : ' Not rated in a review yet.'}
                          {outcome.changedAfterConfirm
                            ? ' It changed after it was confirmed.'
                            : ''}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}
              <TextArea
                title="Explain in your own words"
                name="endNote"
                value={note}
                maxLength={MAX_NOTE}
                onChange={(event) => setNote(event.target.value)}
              />
            </div>
          </PagePanel>
        </div>
        <div className={styles.stack}>
          {record.reasonRequired && (
            <PagePanel
              title={`What ${first} will see`}
              action={
                <Pill size="sm" tone="neutral">
                  HR reads it first
                </Pill>
              }>
              <p className={styles.text}>
                {summary ?? 'Choose a reason to see the summary.'}
              </p>
            </PagePanel>
          )}
          <PagePanel>
            <div className={styles.stack}>
              {record.reasonRequired && (
                <p className={styles.small}>
                  The End employment button stays off until a reason is chosen.
                </p>
              )}
              <div className={styles.actions}>
                <Button
                  variant="outline"
                  onClick={() => navigate(employeePath)}>
                  Cancel
                </Button>
                <Button
                  variant="ink"
                  disabled={blocked}
                  loading={isSaving}
                  onClick={() => void end()}>
                  End employment
                </Button>
              </div>
            </div>
          </PagePanel>
        </div>
      </div>
    </PageShell>
  )
}
