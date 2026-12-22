export type ComparisonStatus = 'ahead' | 'on_track' | 'behind'

export interface DepartmentComparison {
  department: string
  people: number
  attainment: number | null
  gap: number | null
  status: ComparisonStatus | null
}

export interface Recommendation {
  title: string
  detail: string
}

export interface SavedRecommendations {
  items: Recommendation[]
  current: boolean
  at: string
}

export type RevenueComparison =
  | { available: false; quarter: string }
  | {
      available: true
      quarter: string
      currency: string
      revenueGoal: number
      revenueSoFar: number
      version: number
      revenuePercent: number
      suppliedByName: string
      suppliedAt: string
      attainment: number | null
      gap: number | null
      departments: DepartmentComparison[]
      recommendations: SavedRecommendations | null
    }
