import { httpClient } from '@/features/auth/services/httpClient'

import { EntitiesView, NewCompany, Place } from '../entityTypes'
import { Envelope } from '../types'
import { MY_WORK_KEY, staffBase } from './peopleService'

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

export const entitiesKey = (organizationId: string) =>
  `${staffBase(organizationId)}/entities`

export const fetchEntities = (key: string) =>
  unwrap<EntitiesView>(httpClient.get(key))

export const groupTotalsKey = (staffId: string) =>
  `${MY_WORK_KEY}/${staffId}/group-totals`

export const addNewEntity = (
  organizationId: string,
  company: NewCompany,
  place: Place,
) =>
  unwrap<{ entity: { id: string } }>(
    httpClient.post(entitiesKey(organizationId), { ...company, ...place }),
  )

export const linkEntity = (
  organizationId: string,
  existingOrganizationId: string,
  place: Place,
) =>
  unwrap<{ entity: { id: string } }>(
    httpClient.post(`${entitiesKey(organizationId)}/link`, {
      existingOrganizationId,
      ...place,
    }),
  )

export const saveEntityPlace = (
  organizationId: string,
  entityId: string,
  place: Place,
) =>
  unwrap<Record<string, never>>(
    httpClient.put(`${entitiesKey(organizationId)}/${entityId}`, place),
  )

export const addGroupHr = (organizationId: string, userId: string) =>
  unwrap<Record<string, never>>(
    httpClient.post(`${staffBase(organizationId)}/group-hr`, { userId }),
  )

export const removeGroupHr = (organizationId: string, userId: string) =>
  unwrap<Record<string, never>>(
    httpClient.delete(`${staffBase(organizationId)}/group-hr/${userId}`),
  )
