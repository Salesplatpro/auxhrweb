export interface EfficiencySnapshot {
  quarter: string
  score: number | null
  partial: boolean
  parts: Array<{
    key: 'goals' | 'reports' | 'rating'
    weight: number
    value: number | null
  }>
  goals: number
  reports: number
  feedback: Array<{ month: string; rating: number }>
}

export interface EfficiencyRecommendation {
  text: string
  suggested: boolean
}

export interface EfficiencyReport {
  id: string
  quarter: string
  snapshot: EfficiencySnapshot
  recommendations: EfficiencyRecommendation[]
  status: 'private' | 'shared'
  reviewedByName: string
  reviewedAt: string
  sharedAt: string | null
  reply: string | null
  replyAt: string | null
  version: number
}

export interface ManagerEfficiencyReport {
  report: EfficiencyReport | null
  snapshot: EfficiencySnapshot
  suggestions: string[]
}

export type MyEfficiencyReport = Omit<
  EfficiencyReport,
  'id' | 'status' | 'version'
>

export interface AiUseRow {
  key: string
  label: string
  used: number
  kept: number | null
  keptLabel: string | null
  minutesSaved: number
}

export interface AiEfficiency {
  from: string
  to: string
  hoursSaved: number
  reportsWithoutReminder: { count: number; total: number }
  adviceHelpful: { helpful: number; answered: number }
  adviceDismissed: number
  uses: AiUseRow[]
}
