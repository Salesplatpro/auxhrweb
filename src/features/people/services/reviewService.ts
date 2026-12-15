import { httpClient } from '@/features/auth/services/httpClient'

import {
  CycleReview,
  CycleReviewForm,
  CycleReviewInput,
  FeedbackForm,
  FeedbackInput,
} from '../reviewTypes'
import { Envelope, MonthlyFeedback } from '../types'

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

/** `base` is the HR or manager performance path, so both share one form. */
export const feedbackFormKey = (base: string, month?: string) =>
  month ? `${base}/monthly-feedback?month=${month}` : `${base}/monthly-feedback`

export const fetchFeedbackForm = (key: string) =>
  unwrap<FeedbackForm>(httpClient.get(key))

export const saveFeedbackDraft = (
  base: string,
  month: string,
  input: FeedbackInput,
) =>
  unwrap<{ savedAt: string }>(
    httpClient.put(`${base}/monthly-feedback/${month}/draft`, input),
  )

export const sendFeedback = (
  base: string,
  month: string,
  input: FeedbackInput,
) =>
  unwrap<{ feedback: MonthlyFeedback }>(
    httpClient.post(`${base}/monthly-feedback/${month}/send`, input),
  ).then((data) => data.feedback)

export const cycleReviewKey = (base: string) => `${base}/quarterly-review`

export const fetchCycleReviewForm = (key: string) =>
  unwrap<CycleReviewForm>(httpClient.get(key))

export const saveCycleReviewDraft = (
  base: string,
  cycleId: string,
  input: CycleReviewInput,
) =>
  unwrap<{ savedAt: string }>(
    httpClient.put(`${base}/quarterly-review/${cycleId}/draft`, input),
  )

export const sendCycleReview = (
  base: string,
  cycleId: string,
  input: CycleReviewInput,
) =>
  unwrap<{ review: CycleReview }>(
    httpClient.post(`${base}/quarterly-review/${cycleId}/send`, input),
  ).then((data) => data.review)
