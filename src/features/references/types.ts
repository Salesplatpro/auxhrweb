import type { ReferenceStatus } from './referenceRules'

export type Referee = {
  id: string
  name: string
  email: string
  relationship: string
  status: ReferenceStatus
  sentAt: string | null
  expiresAt: string
  answeredAt: string | null
}

export type RefereeList = {
  applicationId: string
  references: Referee[]
}

export type Envelope<T> = {
  success: boolean
  data: T
}

export type RefereeQuestion = {
  key: string
  question: string
  required: boolean
  type: 'text' | 'yesno'
}

export type RefereeRequest = {
  refereeName: string
  candidateName: string
  jobTitle: string
  companyName: string | null
  expiresAt: string
  link?: { opens: number; maxOpens: number }
  questions: RefereeQuestion[]
}

export type RefereeAnswer = {
  key: string
  question: string
  answer: string
}

export type ReferenceLink = {
  opens: number
  maxOpens: number
  revoked: boolean
  /** Every open, earlier links included. */
  history: {
    at: string
    ip: string
    userAgent: string
    currentLink: boolean
  }[]
}

export type RefereeWithAnswers = Referee & {
  answers: RefereeAnswer[] | null
  link?: ReferenceLink
}

export type CompanyReferences = {
  applicationId: string
  references: RefereeWithAnswers[]
}
