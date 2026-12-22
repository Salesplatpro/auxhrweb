export type GroupRole = 'owner' | 'group_hr' | 'executive'

export interface EntityRow {
  id: string
  name: string
  country: string | null
  region: string | null
  people: number
  hrAdmins: Array<{ userId: string; name: string }>
  rulesMissing: number
  totals: { goalsOnTrack: number | null; reportsOnTime: number | null }
}

export interface EntitiesView {
  group: { id: string; name: string } | null
  role: GroupRole
  entities: EntityRow[]
  groupHr: Array<{ userId: string; name: string }>
  executives: { total: number; names: string[] }
}

export interface Place {
  country: string
  region: string | null
}

export interface NewCompany {
  name: string
  email: string
  address: string
  industry: string
  linkedin: string
}
