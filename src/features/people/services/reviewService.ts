import { httpClient } from '@/features/auth/services/httpClient'

import {
  CycleReview,
  CycleReviewForm,
  CycleReviewInput,
  FeedbackForm,
  FeedbackInput,
  MyReview,
  ReviewSetup,
  ReviewSetupInput,
} from '../reviewTypes'
import { Envelope, MonthlyFeedback } from '../types'
import { MY_WORK_KEY } from './peopleService'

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

export const addDottedComment = (
  base: string,
  cycleId: string,
  comment: string,
) =>
  unwrap<CycleReviewForm>(
    httpClient.post(`${base}/quarterly-review/${cycleId}/dotted-comment`, {
      comment,
    }),
  )

export const reviewSetupKey = (organizationId: string, goalCycleId: string) =>
  `/organizations/${organizationId}/goal-cycles/${goalCycleId}/review`

export const fetchReviewSetup = (key: string) =>
  unwrap<ReviewSetup>(httpClient.get(key))

export const saveReviewSetup = (key: string, input: ReviewSetupInput) =>
  unwrap<ReviewSetup>(httpClient.put(key, input))

export type ReviewStep = 'open' | 'release' | 'close'

export const moveReview = (key: string, step: ReviewStep) =>
  unwrap<ReviewSetup>(httpClient.post(`${key}/${step}`))

export const myReviewKey = (staffId: string) =>
  `${MY_WORK_KEY}/${staffId}/self-review`

export const fetchMyReview = (key: string) =>
  unwrap<MyReview>(httpClient.get(key))

export const submitSelfReview = (
  staffId: string,
  input: {
    text: string
    answers: Array<{ questionId: string; answer: string }>
  },
) => unwrap<MyReview>(httpClient.post(myReviewKey(staffId), input))

export interface FeedbackQuestion {
  key: string
  label: string
}

export const feedbackQuestionsKey = (organizationId: string) =>
  `/organizations/${organizationId}/feedback-questions`

export const fetchFeedbackQuestions = (key: string) =>
  unwrap<{ questions: FeedbackQuestion[] }>(httpClient.get(key))

export const saveFeedbackQuestions = (
  key: string,
  questions: Array<{ key: string | null; label: string }>,
) =>
  unwrap<{ questions: FeedbackQuestion[] }>(httpClient.put(key, { questions }))
