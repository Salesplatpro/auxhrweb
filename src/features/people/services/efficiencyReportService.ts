import { httpClient } from '@/features/auth/services/httpClient'

import {
  AiEfficiency,
  EfficiencyRecommendation,
  EfficiencyReport,
  ManagerEfficiencyReport,
  MyEfficiencyReport,
} from '../efficiencyReportTypes'
import { Envelope } from '../types'
import { MY_WORK_KEY, staffBase } from './peopleService'

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

export const managerReportKey = (base: string) => `${base}/efficiency-report`

export const fetchManagerReport = (key: string) =>
  unwrap<ManagerEfficiencyReport>(httpClient.get(key))

export const saveManagerReport = (
  base: string,
  input: {
    recommendations: EfficiencyRecommendation[]
    share: boolean
    version: number | null
  },
) =>
  unwrap<{ report: EfficiencyReport }>(
    httpClient.put(managerReportKey(base), input),
  ).then((data) => data.report)

export const myReportKey = (staffId: string) =>
  `${MY_WORK_KEY}/${staffId}/efficiency-report`

export const fetchMyReport = (key: string) =>
  unwrap<{ report: MyEfficiencyReport | null }>(httpClient.get(key)).then(
    (data) => data.report,
  )

export const replyToReport = (staffId: string, reply: string) =>
  unwrap<Record<string, never>>(
    httpClient.post(`${myReportKey(staffId)}/reply`, { reply }),
  )

export const aiEfficiencyKey = (organizationId: string) =>
  `${staffBase(organizationId)}/ai-efficiency`

export const fetchAiEfficiency = (key: string) =>
  unwrap<AiEfficiency>(httpClient.get(key))
