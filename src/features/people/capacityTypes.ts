export type TeamCapacity = 'stretched' | 'balanced' | 'available'

export interface TeamForecast {
  team: string
  people: number
  capacity: TeamCapacity
  reason: string
}

export interface ForecastInput {
  key: 'workload' | 'goals' | 'leave' | 'vacancies'
  label: string
  detail: string
  count: number
}

export interface CapacityForecast {
  from: string
  to: string
  teams: TeamForecast[]
  inputs: ForecastInput[]
}
