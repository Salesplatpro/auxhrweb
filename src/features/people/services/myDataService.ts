import { httpClient } from '@/features/auth/services/httpClient'

import { MyData } from '../myDataTypes'
import { Envelope } from '../types'
import { MY_WORK_KEY } from './peopleService'

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

export const myDataKey = (staffId: string) =>
  `${MY_WORK_KEY}/${staffId}/my-data`

export const fetchMyData = (staffId: string) =>
  unwrap<MyData>(httpClient.get(myDataKey(staffId)))

export const fetchMyDataExport = (staffId: string) =>
  unwrap<Record<string, unknown>>(
    httpClient.get(`${myDataKey(staffId)}/export`),
  )
