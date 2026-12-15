import { httpClient } from '@/features/auth/services/httpClient'

import { HrAdminInput, HrAdminsData, PeopleRights } from '../hrAdminTypes'
import { Envelope } from '../types'
import { staffBase } from './peopleService'

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

export const peopleRightsKey = (organizationId: string) =>
  `${staffBase(organizationId)}/access/rights`

export const fetchPeopleRights = (organizationId: string) =>
  unwrap<{ rights: PeopleRights }>(
    httpClient.get(peopleRightsKey(organizationId)),
  ).then((data) => data.rights)

export const hrAdminsKey = (organizationId: string) =>
  `${staffBase(organizationId)}/hr-admins`

export const fetchHrAdmins = (organizationId: string) =>
  unwrap<HrAdminsData>(httpClient.get(hrAdminsKey(organizationId)))

export const saveHrAdmin = (
  organizationId: string,
  memberId: string,
  input: HrAdminInput,
) =>
  unwrap<HrAdminsData>(
    httpClient.put(`${hrAdminsKey(organizationId)}/${memberId}`, input),
  )

export const removeHrAdmin = (organizationId: string, memberId: string) =>
  unwrap<HrAdminsData>(
    httpClient.delete(`${hrAdminsKey(organizationId)}/${memberId}`),
  )
