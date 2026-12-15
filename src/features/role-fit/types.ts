export type RoleFitKind = 'multiple_choice' | 'short_answer'

export interface RoleFitQuestion {
  id: string
  position: number
  skill: string
  kind: RoleFitKind
  question: string
  options: string[]
  correctOption: number | null
  guide: string | null
  minutes: number
}

export interface RoleFitTest {
  id: string | null
  jobId: string
  roleName: string | null
  skills: string[]
  status: 'draft' | 'published'
  passMark: number
  timeLimitMinutes: number
  randomOrder: boolean
  retakesAllowed: boolean
  publishedAt: string | null
  live: boolean
  questions: RoleFitQuestion[]
}

export interface RoleFitSettings {
  skills?: string[]
  passMark?: number
  timeLimitMinutes?: number
  randomOrder?: boolean
  retakesAllowed?: boolean
}

export type RoleFitQuestionInput = Omit<RoleFitQuestion, 'id' | 'position'>

export interface CandidateQuestion {
  id: string
  skill: string
  kind: RoleFitKind
  question: string
  options: string[]
  minutes: number
}

export interface RoleFitPreview {
  timeLimitMinutes: number
  questions: CandidateQuestion[]
}

export interface RoleFitAttempt {
  attemptId: string
  attemptNumber: number
  startedAt: string
  endsAt: string
  timeLimitMinutes: number
  questions: CandidateQuestion[]
}

export interface RoleFitResult {
  outcome: 'passed' | 'retake' | 'rejected'
  retryAt: string | null
}

export type Envelope<T> = { data: T }
