import type { LineResult, PeriodOutcome } from './onboardingTypes'
import { FeedbackScores, MonthlyFeedback } from './types'

export interface Draft<T> {
  content: T
  savedAt: string
  savedByName: string
}

export interface FeedbackInput {
  scores: Partial<Record<keyof FeedbackScores, number | null>>
  wentWell: string
  toImprove: string
  /** E4: optional results for the onboarding outcomes due this period. */
  outcomeResults?: Array<{ outcomeId: string; result: LineResult | null }>
}

export interface FeedbackForm {
  month: string
  months: string[]
  questions: Array<{ key: keyof FeedbackScores; label: string }>
  entry: MonthlyFeedback | null
  draft: Draft<FeedbackInput> | null
  trend: Array<{ month: string; average: number }>
  /** E4: confirmed onboarding outcomes due next, which this feedback may rate. */
  outcomes?: PeriodOutcome[]
}

export interface ReviewedGoal {
  goalId: string
  title: string
  progress: number
  selfScore: number | null
  score: number
  comment: string
}

export interface CycleReview {
  id: string
  goals: ReviewedGoal[]
  summary: string
  focus: string
  rating?: number | null
  authorName: string
  sentAt: string
}

export interface CycleReviewInput {
  goals: Array<{ goalId: string; score: number | null; comment: string }>
  summary: string
  focus: string
  rating?: number | null
}

export interface RatingLevel {
  level: number
  name: string
  meaning: string
}

export interface CycleReviewForm {
  cycle: {
    id: string
    name: string
    startsOn: string
    endsOn: string
  } | null
  goals: Array<{
    goalId: string
    title: string
    status: string
    progress: number
    selfScore: number | null
  }>
  review: CycleReview | null
  draft: Draft<CycleReviewInput> | null
  ratingScale?: RatingLevel[]
}
