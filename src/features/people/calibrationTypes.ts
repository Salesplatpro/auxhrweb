export interface CalibrationManager {
  managerId: string | null
  name: string
  people: number
  average: number
  topShare: number
  flagged: boolean
  note: string
}

export interface CalibrationView {
  status: 'draft' | 'open' | 'released' | 'closed'
  locked: boolean
  lockedAt: string | null
  lockedByName: string | null
  canChange: boolean
  scope: { departmentId: string | null; name: string }
  departments: Array<{ id: string; name: string }>
  expected: number
  rated: number
  missing: number
  average: number | null
  companyAverage: number | null
  topShare: number | null
  companyTopShare: number | null
  changes: number
  distribution: Array<{
    level: number
    name: string
    percent: number
    guide: number
  }>
  managers: CalibrationManager[]
  comparison: {
    departmentId: string
    name: string
    average: number | null
    rated: number
  } | null
}

export interface CalibrationPerson {
  staffId: string
  fullName: string
  rating: number
  ratingName: string
  changed: boolean
}

export interface RatingChange {
  id: string
  staffId: string
  fullName: string
  oldRating: number
  newRating: number
  reason: string
  changedByName: string
  createdAt: string
}
