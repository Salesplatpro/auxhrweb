import type { Goal, WeeklyReport } from './types'

export type CoachScope = 'goals' | 'goals_reports'

export interface AdviceLevel {
  id: string
  name: string
  people: number
  aiAdvice: boolean
}

export interface AdviceCoach {
  id: string
  staffId: string
  executiveName: string
  coachName: string
  scope: CoachScope
  since: string
  until: string | null
  active: boolean
}

export interface AdviceSettings {
  levels: AdviceLevel[]
  coaches: AdviceCoach[]
  executives: Array<{ staffId: string; fullName: string }>
  members: Array<{ memberId: string; name: string }>
}

export interface CoachInput {
  staffId: string
  coachMemberId: string
  scope: CoachScope
  since: string
  until: string | null
}

export interface CoachedPerson {
  staffId: string
  fullName: string
  scope: CoachScope
  until: string | null
}

export interface CoachedRead {
  staffId: string
  fullName: string
  scope: CoachScope
  goals: Goal[]
  reports: WeeklyReport[] | null
}
