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

export type ReviewCycleStatus = 'draft' | 'open' | 'released' | 'closed'

export interface ReviewCycleSummary {
  id: string
  managerDueOn: string
  talksFrom: string
  talksTo: string
  status: ReviewCycleStatus
}

export interface SelfReview {
  text: string
  answers: Array<{ questionId: string; question: string; answer: string }>
  submittedAt: string
}

export interface DottedComment {
  authorName: string
  comment: string
  createdAt: string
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
  reviewCycle?: ReviewCycleSummary | null
  selfReview?: SelfReview | null
  weeksReported?: { sent: number; weeks: number } | null
  dottedComments?: DottedComment[]
  canComment?: boolean
}

export interface ReviewSetup {
  goalCycle: {
    id: string
    name: string
    startsOn: string
    endsOn: string
    status: string
  }
  review: {
    id: string
    goalCycleId: string
    selfOpensOn: string
    managerDueOn: string
    talksFrom: string
    talksTo: string
    status: ReviewCycleStatus
    questions: Array<{ id: string; departmentId: string; text: string }>
  } | null
  departments: Array<{ id: string; name: string }>
  ratingScale: RatingLevel[]
  included: number
  leftOut: number
  missingManager: number
  withApprovedGoals: number
  progress: { selfSubmitted: number; sentToHr: number; released: number }
}

export interface ReviewSetupInput {
  selfOpensOn: string
  managerDueOn: string
  talksFrom: string
  talksTo: string
  questions: Array<{ departmentId: string; text: string }>
}

export interface MyReview {
  review: {
    goalCycleName: string
    selfOpensOn: string
    managerDueOn: string
    talksFrom: string
    talksTo: string
    status: ReviewCycleStatus
    canWrite: boolean
  } | null
  questions: Array<{ id: string; text: string }>
  selfReview: SelfReview | null
  managerReview: {
    summary: string
    focus: string
    rating: number | null
    ratingName: string | null
    authorName: string
    sentAt: string
  } | null
}
