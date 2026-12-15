export type PeopleCapability = 'reports' | 'goals' | 'reminders'

export const PEOPLE_CAPABILITIES: PeopleCapability[] = [
  'reports',
  'goals',
  'reminders',
]

export interface PeopleRights {
  /** The departments a department HR admin is limited to; null sees everyone. */
  departmentIds: string[] | null
  capabilities: PeopleCapability[]
}

export interface DepartmentReach {
  id: string
  name: string
  people: number
}

export interface HrAdmin {
  memberId: string | null
  userId: string
  name: string
  title: string | null
  kind: 'owner' | 'admin' | 'department'
  departments: DepartmentReach[] | null
  /** Null for the owner, who can do everything. */
  capabilities: PeopleCapability[] | null
}

export interface HrAdminsData {
  admins: HrAdmin[]
  candidates: Array<{ memberId: string; name: string; title: string | null }>
  departments: DepartmentReach[]
}

export interface HrAdminInput {
  departmentIds: string[] | null
  capabilities: PeopleCapability[]
}
