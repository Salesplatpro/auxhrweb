import { httpClient } from '@/features/auth/services/httpClient'
import { MY_WORK_KEY } from '@/features/people/services/peopleService'
import { Envelope } from '@/features/people/types'

export type OneToOneRole = 'manager' | 'report'
export type ActionOwner = 'manager' | 'report'

export interface AgendaItem {
  id: string | null
  text: string
  done: boolean
}

export interface OneToOneAction {
  id: string | null
  text: string
  owner: ActionOwner
  dueOn: string | null
  done: boolean
}

export interface OneToOne {
  id: string
  heldOn: string
  minutes: number
  role: OneToOneRole
  managerName: string
  reportName: string
  agenda: AgendaItem[]
  notes: string
  actions: OneToOneAction[]
  version: number
}

export interface OneToOneList {
  with: { staffId: string; fullName: string }
  role: OneToOneRole
  canSchedule: boolean
  items: Array<{ id: string; heldOn: string; minutes: number }>
}

export interface OneToOneManager {
  staffId: string
  fullName: string
  lastHeldOn: string
}

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

const base = (staffId: string) => `${MY_WORK_KEY}/${staffId}/one-to-ones`

export const myOneToOnesKey = base

export const fetchMyOneToOnes = (key: string) =>
  unwrap<{ managers: OneToOneManager[] }>(httpClient.get(key))

export const oneToOneListKey = (staffId: string, otherStaffId: string) =>
  `${base(staffId)}/with/${otherStaffId}`

export const fetchOneToOneList = (key: string) =>
  unwrap<OneToOneList>(httpClient.get(key))

export const oneToOneKey = (staffId: string, id: string) =>
  `${base(staffId)}/${id}`

export const fetchOneToOne = (key: string) =>
  unwrap<OneToOne>(httpClient.get(key))

export const scheduleOneToOne = (
  staffId: string,
  input: { reportStaffId: string; heldOn: string; minutes: number },
) => unwrap<OneToOne>(httpClient.post(base(staffId), input))

export const saveOneToOne = (
  staffId: string,
  id: string,
  input: Pick<OneToOne, 'agenda' | 'notes' | 'actions' | 'version'>,
) => unwrap<OneToOne>(httpClient.put(oneToOneKey(staffId, id), input))
