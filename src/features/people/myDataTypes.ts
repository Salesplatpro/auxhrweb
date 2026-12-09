export type DataCategory =
  | 'goals'
  | 'weekly_reports'
  | 'monthly_feedback'
  | 'quarterly_reviews'
  | 'role'

export interface HeldCategory {
  key: DataCategory
  items: number
  lastUpdated: string | null
  readers: string[]
}

export interface OwnDataRead {
  id: string
  createdAt: string
  actorName: string
  actorRole: string | null
  detail: string | null
}

export interface ReportingLineEntry {
  type: string
  managerName: string
  startsOn: string
  endsOn: string | null
}

export interface SentReview {
  id: string
  cycleName: string
  authorName: string
  sentAt: string
  summary: string
  focus: string
  goals: Array<{ title: string; score: number | null; comment: string }>
}

export interface MyData {
  categories: HeldCategory[]
  reads: OwnDataRead[]
  role: {
    jobTitle: string
    roleTitle: string | null
    levelName: string | null
    department: string | null
    lines: ReportingLineEntry[]
  }
  reviews: SentReview[]
}
