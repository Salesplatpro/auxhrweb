import { AccessArea, AccessLevel } from '../types'

export const AREA_LABELS: Record<AccessArea, string> = {
  jobs: 'Jobs',
  candidates: 'Candidates',
  peopleData: 'People data',
  pay: 'Pay',
  performance: 'Performance',
  billing: 'Billing',
}

export const AREAS = Object.keys(AREA_LABELS) as AccessArea[]

const LEVEL_LABELS: Record<AccessLevel, string> = {
  all: 'Yes',
  own: 'Own jobs',
  department: 'Own department',
  team: 'Own team',
  read: 'Read only',
  summary: 'Summary only',
  none: 'No',
}

export const levelLabel = (level: AccessLevel): string => LEVEL_LABELS[level]
