export type Relation = 'self' | 'manager' | 'peer' | 'direct_report'
export type Phase = 'scheduled' | 'open' | 'closed' | 'results'

export interface Cycle {
  id: string
  name: string
  opensOn: string
  answersDueOn: string
  resultsOn: string
  phase: Phase
  people: number
  asked: number
  sent: number
}

export interface Question {
  key: string
  text: string
  kind: 'rating' | 'comment'
}

export interface Feedback360Setup {
  cycles: Cycle[]
  rules: {
    anonymous: true
    minGroup: number
    peers: { min: number; max: number }
    directReports: { max: number }
    maxComment: number
    questions: Question[]
  }
}

export interface CycleInput {
  name: string
  opensOn: string
  answersDueOn: string
  resultsOn: string
}

export interface ProgressRow {
  staffId: string
  fullName: string
  source: 'required' | 'asked'
  selfSent: boolean
  managerSent: boolean
  peersChosen: number
  peersSent: number
  reportsAsked: number
  reportsSent: number
}

export interface Progress {
  rows: ProgressRow[]
  total: number
}

export interface RequestRow {
  id: string
  cycleName: string
  answersDueOn: string
  subjectName: string
  relation: Relation
  state: 'not_started' | 'draft' | 'sent'
  answered: number
}

export interface Answers {
  ratings: Record<string, number>
  comments: Record<string, string>
}

export interface RequestForm extends RequestRow {
  questions: {
    rated: Array<{ key: string; text: string }>
    comments: Array<{ key: string; text: string }>
  }
  answers: Answers
  total: number
  canEdit: boolean
}

export interface My360Round {
  cycleId: string
  name: string
  phase: Phase
  answersDueOn: string
  resultsOn: string
  source: 'required' | 'asked'
  selfSent: boolean
  peers: Array<{ staffId: string; fullName: string }>
  canChoosePeers: boolean
  resultsReady: boolean
}

export interface My360 {
  rounds: My360Round[]
  askable: Array<{ cycleId: string; name: string; answersDueOn: string }>
  rules: { peersMin: number; peersMax: number }
}

export interface Candidate {
  staffId: string
  fullName: string
  jobTitle: string | null
}

export interface GroupResult {
  relation: Relation
  label: string
  asked: number
  sent: number
  visible: boolean
  reason: string | null
  averages: Array<{ key: string; text: string; average: number | null }>
}

export interface Themes {
  keep: string[]
  change: string[]
  basedOn: number
  createdAt: string
}

export interface Feedback360Results {
  cycle: { id: string; name: string }
  groups: GroupResult[]
  themes: Themes | null
  themesState: 'ready' | 'stale' | 'available' | 'too_few'
  minGroup: number
}
