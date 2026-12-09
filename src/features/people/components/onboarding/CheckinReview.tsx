import React, { useEffect, useState } from 'react'

import { Alert } from '@/components/feedback/Alert'
import { CheckBox } from '@/components/forms/CheckBox'
import { Select } from '@/components/forms/Select'
import { TextArea } from '@/components/forms/TextArea'
import { PageHero } from '@/components/layout/PageHero'
import { PagePanel } from '@/components/layout/PagePanel'
import { Button, EmptyState } from '@/components/ui'
import { Pill } from '@/components/ui/Pill'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { Spinner } from '@/components/ui/Spinner'
import { getErrorMessage } from '@/utils/getErrorMessage'
import { notify } from '@/utils/toastNotifications'

import { useCheckinForm } from '../../hooks/useOnboarding'
import {
  CheckinForm,
  CheckinInput,
  CheckinRating,
  LineResult,
  Recommendation,
} from '../../onboardingTypes'
import {
  saveCheckinDraft,
  shareCheckin,
} from '../../services/onboardingService'
import { formatDateOnly } from '../../utils/formatDate'
import { firstNameOf } from '../../utils/nameParts'
import {
  NOTE_TAGS,
  RATING,
  RATING_OPTIONS,
  RECOMMENDATION_OPTIONS,
  RESULT,
  RESULT_OPTIONS,
  reviewName,
} from '../../utils/onboardingLabels'
import styles from './Onboarding.module.scss'

const MAX_TEXT = 2000

const inputOf = (form: CheckinForm): CheckinInput => ({
  rating: form.saved?.rating ?? null,
  lines: form.rows.map((row) => {
    const saved = form.saved?.lines.find(
      (line) => line.outcomeId === row.outcomeId,
    )
    return {
      outcomeId: row.outcomeId,
      result: saved?.result ?? null,
      note: saved?.note ?? '',
    }
  }),
  wentWell: form.saved?.wentWell ?? '',
  toImprove: form.saved?.toImprove ?? '',
  support: form.saved?.support ?? '',
  recommendation: form.saved?.recommendation ?? null,
  recommendationReason: form.saved?.recommendationReason ?? '',
  extendOutcomeIds: form.saved?.extendOutcomeIds ?? [],
})

const SharedReview: React.FC<{ form: CheckinForm }> = ({ form }) => {
  const saved = form.saved!
  const review = form.review!
  const first = firstNameOf(form.staffName)
  return (
    <div className={styles.stack}>
      <PagePanel
        title="Outcomes"
        hint={`Shared ${formatDateOnly(review.sharedAt)} by ${
          review.authorName
        }${review.writtenAsHr ? ', written as HR' : ''}.`}>
        {saved.lines.length === 0 ? (
          <p className={styles.muted}>No outcomes were due at this review.</p>
        ) : (
          <ul className={styles.list}>
            {saved.lines.map((line) => (
              <li key={line.outcomeId}>
                <div className={styles.cell}>
                  <span className={styles.strong}>{line.title}</span>
                  {line.note && (
                    <span className={styles.text}>{line.note}</span>
                  )}
                </div>
                <Pill size="sm" tone={RESULT[line.result].tone}>
                  {RESULT[line.result].label}
                </Pill>
              </li>
            ))}
          </ul>
        )}
      </PagePanel>
      <PagePanel title="Overall">
        <dl className={styles.facts}>
          <div>
            <dt>Overall rating</dt>
            <dd>{saved.rating ? RATING[saved.rating].label : 'Not rated'}</dd>
          </div>
          <div>
            <dt>What went well</dt>
            <dd>{saved.wentWell || 'Nothing written'}</dd>
          </div>
          <div>
            <dt>What needs to improve</dt>
            <dd>{saved.toImprove || 'Nothing written'}</dd>
          </div>
          <div>
            <dt>Support I will give</dt>
            <dd>{saved.support || 'Nothing written'}</dd>
          </div>
          {saved.recommendation && (
            <div>
              <dt>Recommendation</dt>
              <dd>
                {
                  RECOMMENDATION_OPTIONS.find(
                    (option) => option.value === saved.recommendation,
                  )?.label
                }
                {saved.recommendationReason
                  ? `. ${saved.recommendationReason}`
                  : ''}
              </dd>
            </div>
          )}
        </dl>
      </PagePanel>
      <PagePanel title={`${first}'s reply`}>
        {review.reply ? (
          <div className={styles.tight}>
            <p className={styles.text}>{review.reply}</p>
            <p className={styles.small}>
              Knows what is expected: {review.knowsExpectations ? 'Yes' : 'No'}.
              Replied {formatDateOnly(review.repliedAt)}.
            </p>
          </div>
        ) : (
          <p className={styles.muted}>{first} has not replied yet.</p>
        )}
      </PagePanel>
    </div>
  )
}

interface ReviewFormProps {
  form: CheckinForm
  base: string
  day: number
  onSaved: (form: CheckinForm) => Promise<unknown>
  onDone: () => void
}

const ReviewForm: React.FC<ReviewFormProps> = ({
  form,
  base,
  day,
  onSaved,
  onDone,
}) => {
  const first = firstNameOf(form.staffName)
  const [values, setValues] = useState(() => inputOf(form))
  const [showErrors, setShowErrors] = useState(false)
  const [saving, setSaving] = useState<'draft' | 'share' | null>(null)

  useEffect(() => setValues(inputOf(form)), [form])

  const set = (patch: Partial<CheckinInput>) =>
    setValues((current) => ({ ...current, ...patch }))
  const setLine = (
    outcomeId: string,
    patch: { result?: LineResult; note?: string },
  ) =>
    set({
      lines: values.lines.map((line) =>
        line.outcomeId === outcomeId ? { ...line, ...patch } : line,
      ),
    })

  const missing = {
    lines: values.lines.some((line) => !line.result),
    rating: !values.rating,
    recommendation: form.needsRecommendation && !values.recommendation,
    reason:
      form.needsRecommendation &&
      values.recommendation !== 'confirm' &&
      !values.recommendationReason?.trim(),
  }

  const payload = (): CheckinInput => ({
    ...values,
    recommendation: form.needsRecommendation ? values.recommendation : null,
    recommendationReason: values.recommendationReason?.trim() || null,
    extendOutcomeIds:
      values.recommendation === 'extend' ? values.extendOutcomeIds : [],
  })

  const save = async (kind: 'draft' | 'share') => {
    if (kind === 'share') {
      setShowErrors(true)
      if (Object.values(missing).some(Boolean)) return
    }
    setSaving(kind)
    try {
      const saved = await (kind === 'share' ? shareCheckin : saveCheckinDraft)(
        base,
        day,
        payload(),
      )
      await onSaved(saved)
      notify(
        'success',
        kind === 'share' ? `Review shared with ${first}` : 'Draft saved',
      )
      if (kind === 'share') onDone()
    } catch (error) {
      notify('error', getErrorMessage(error, 'We could not save the review.'))
    } finally {
      setSaving(null)
    }
  }

  return (
    <>
      <div className={styles.actions}>
        <Button
          variant="outline"
          pill
          loading={saving === 'draft'}
          disabled={!!saving}
          onClick={() => void save('draft')}>
          Save draft
        </Button>
        <Button
          variant="ink"
          pill
          loading={saving === 'share'}
          disabled={!!saving}
          onClick={() => void save('share')}>
          Save and share with {first}
        </Button>
      </div>
      <PagePanel
        title={`Day ${day} outcomes`}
        hint={`Rate each outcome and add a short comment. ${first} can see both.`}>
        <div className={styles.stack}>
          {form.unconfirmed.length > 0 && (
            <Alert variant="warning" title="Not confirmed yet">
              {first} has not confirmed{' '}
              {form.unconfirmed.map((item) => item.title).join(', ')}, so it
              can&apos;t be rated in this review.
            </Alert>
          )}
          {form.rows.length === 0 && (
            <p className={styles.muted}>
              No confirmed outcomes fall due at this review.
            </p>
          )}
          {form.rows.map((row) => {
            const line = values.lines.find(
              (item) => item.outcomeId === row.outcomeId,
            )!
            return (
              <div key={row.outcomeId} className={styles.card}>
                <div className={styles.cell}>
                  <span className={styles.strong}>{row.title}</span>
                  <span className={styles.small}>
                    How we will know: {row.measure}
                  </span>
                </div>
                <SegmentedControl
                  label={`Result for ${row.title}`}
                  options={RESULT_OPTIONS}
                  value={line.result ? [line.result] : []}
                  onChange={([value]) =>
                    value &&
                    setLine(row.outcomeId, { result: value as LineResult })
                  }
                />
                {showErrors && !line.result && (
                  <p className={styles.small} role="alert">
                    Rate this outcome Met, Partly met or Not yet.
                  </p>
                )}
                {row.challenge && (
                  <div className={styles.note}>
                    <div className={styles.row}>
                      <span className={styles.strong}>
                        {first} noted a challenge
                      </span>
                      <span className={styles.small}>
                        {formatDateOnly(row.challenge.createdAt)}
                      </span>
                    </div>
                    <p className={styles.text}>{row.challenge.text}</p>
                  </div>
                )}
                <TextArea
                  title="Comment"
                  name={`line-${row.outcomeId}`}
                  value={line.note}
                  maxLength={MAX_TEXT}
                  onChange={(event) =>
                    setLine(row.outcomeId, { note: event.target.value })
                  }
                />
              </div>
            )
          })}
        </div>
      </PagePanel>
      <PagePanel title="Overall">
        <div className={styles.stack}>
          <Select
            label="Overall rating"
            name="rating"
            placeholder="Choose a rating"
            options={RATING_OPTIONS}
            value={values.rating ?? ''}
            error={
              showErrors && missing.rating
                ? 'Choose an overall rating'
                : undefined
            }
            onChange={(value) => set({ rating: value as CheckinRating })}
          />
          <TextArea
            title="What went well"
            name="wentWell"
            value={values.wentWell}
            maxLength={MAX_TEXT}
            onChange={(event) => set({ wentWell: event.target.value })}
          />
          <TextArea
            title="What needs to improve"
            name="toImprove"
            value={values.toImprove}
            maxLength={MAX_TEXT}
            onChange={(event) => set({ toImprove: event.target.value })}
          />
          <TextArea
            title="Support I will give"
            name="support"
            value={values.support}
            maxLength={MAX_TEXT}
            onChange={(event) => set({ support: event.target.value })}
          />
        </div>
      </PagePanel>
      {form.needsRecommendation && (
        <PagePanel
          title="Recommendation"
          hint="Confirm closes the plan. Extend adds 30 days to the outcomes you choose.">
          <div className={styles.stack}>
            <SegmentedControl
              label="Recommendation"
              options={RECOMMENDATION_OPTIONS}
              value={values.recommendation ? [values.recommendation] : []}
              onChange={([value]) =>
                value && set({ recommendation: value as Recommendation })
              }
            />
            {showErrors && missing.recommendation && (
              <p className={styles.small} role="alert">
                Choose Confirm, Extend for 30 days or Not confirmed.
              </p>
            )}
            {values.recommendation === 'extend' && (
              <div className={styles.tight}>
                <p className={styles.strong}>
                  Which outcomes get 30 more days?
                </p>
                {form.extendable.map((item) => (
                  <CheckBox
                    key={item.outcomeId}
                    name="extend"
                    value={item.outcomeId}
                    label={item.title}
                    checked={values.extendOutcomeIds?.includes(item.outcomeId)}
                    onChange={(event) =>
                      set({
                        extendOutcomeIds: event.target.checked
                          ? [...(values.extendOutcomeIds ?? []), item.outcomeId]
                          : (values.extendOutcomeIds ?? []).filter(
                              (id) => id !== item.outcomeId,
                            ),
                      })
                    }
                  />
                ))}
              </div>
            )}
            <TextArea
              title="Reason"
              name="recommendationReason"
              value={values.recommendationReason ?? ''}
              maxLength={MAX_TEXT}
              required={values.recommendation !== 'confirm'}
              error={
                showErrors && missing.reason
                  ? 'Give a reason for this recommendation'
                  : undefined
              }
              onChange={(event) =>
                set({ recommendationReason: event.target.value })
              }
            />
          </div>
        </PagePanel>
      )}
    </>
  )
}

const SidePanels: React.FC<{ form: CheckinForm }> = ({ form }) => {
  const first = firstNameOf(form.staffName)
  return (
    <div className={styles.stack}>
      <PagePanel title="Plan status">
        <dl className={styles.facts}>
          <div>
            <dt>Plan version</dt>
            <dd>{form.planStatus.version}</dd>
          </div>
          <div>
            <dt>Outcomes confirmed</dt>
            <dd>
              {form.planStatus.confirmed} of {form.planStatus.outcomes}
            </dd>
          </div>
          <div>
            <dt>Open questions</dt>
            <dd>{form.planStatus.openQuestions}</dd>
          </div>
        </dl>
      </PagePanel>
      <PagePanel title={`${first}'s notes since the last review`}>
        {form.notesSince.length === 0 ? (
          <p className={styles.muted}>No notes.</p>
        ) : (
          <div className={styles.tight}>
            {form.notesSince.map((note) => (
              <div key={note.id} className={styles.note}>
                <div className={styles.row}>
                  {note.tag && (
                    <Pill size="sm" tone={NOTE_TAGS[note.tag].tone}>
                      {NOTE_TAGS[note.tag].label}
                    </Pill>
                  )}
                  <span className={styles.small}>
                    {formatDateOnly(note.createdAt)}
                  </span>
                </div>
                <p className={styles.text}>{note.text}</p>
              </div>
            ))}
          </div>
        )}
      </PagePanel>
      <PagePanel title="Earlier reviews">
        {form.earlierReviews.length === 0 ? (
          <p className={styles.muted}>None yet.</p>
        ) : (
          <ul className={styles.list}>
            {form.earlierReviews.map((review) => (
              <li key={review.day}>
                <span>Day {review.day}</span>
                {review.rating && (
                  <Pill size="sm" tone={RATING[review.rating].tone}>
                    {RATING[review.rating].label}
                  </Pill>
                )}
              </li>
            ))}
          </ul>
        )}
      </PagePanel>
      <p className={styles.small}>
        Day 60 and day 90 reviews also end with a recommendation: Confirm,
        Extend for 30 days, or Not confirmed with a reason.
      </p>
    </div>
  )
}

interface CheckinReviewProps {
  base: string
  day: number
  breadcrumb?: (staffName: string | null) => React.ReactNode
  onDayChange: (day: number) => void
  onDone: () => void
}

/** N5: a day 7, 30, 60 or 90 review that the hire sees once it is shared. */
export const CheckinReview: React.FC<CheckinReviewProps> = ({
  base,
  day,
  breadcrumb,
  onDayChange,
  onDone,
}) => {
  const { form, isLoading, hasError, mutate } = useCheckinForm(base, day)

  if (isLoading) return <Spinner />
  if (hasError || !form) {
    return (
      <>
        {breadcrumb?.(null)}
        <EmptyState
          title="We could not load this review"
          description="Check your connection and try again."
          action={<Button onClick={() => void mutate()}>Try again</Button>}
        />
      </>
    )
  }

  const first = firstNameOf(form.staffName)
  const shared = !!form.review

  return (
    <>
      {breadcrumb?.(form.staffName)}
      <PageHero
        compact
        title={`${reviewName(day)} for ${form.staffName}`}
        lead={
          shared
            ? `Due ${formatDateOnly(form.dueOn)}. Shared with ${first}.`
            : `Due ${formatDateOnly(
                form.dueOn,
              )}. ${first} sees this review as soon as you share it.`
        }
        actions={
          <Select
            label="Review type"
            name="reviewDay"
            options={form.days.map((slot) => ({
              value: String(slot.day),
              label: reviewName(slot.day),
            }))}
            value={String(day)}
            onChange={(value) => onDayChange(Number(value))}
          />
        }
      />
      <div className={styles.split}>
        <div className={styles.stack}>
          {shared ? (
            <SharedReview form={form} />
          ) : (
            <ReviewForm
              form={form}
              base={base}
              day={day}
              onSaved={(next) => mutate(next, { revalidate: false })}
              onDone={onDone}
            />
          )}
        </div>
        <SidePanels form={form} />
      </div>
    </>
  )
}
