import { GoalPerspective, GoalScope, TrackStatus } from './goalTypes'

export interface MapGoal {
  id: string
  title: string
  scope: GoalScope
  ownerName: string
  progress: number
  track: TrackStatus | null
  parentGoalId: string | null
}

export interface Conflict {
  id: string
  reason: string
  goals: Array<{ id: string; title: string; ownerName: string }>
}

export interface StrategyMap {
  cycle: { id: string; name: string }
  perspectives: Array<{
    key: GoalPerspective
    label: string
    goals: MapGoal[]
  }>
  conflicts: Conflict[]
  truncated: boolean
}
