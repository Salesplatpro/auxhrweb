import { httpClient } from '@/features/auth/services/httpClient'
import { MY_WORK_KEY } from '@/features/people/services/peopleService'
import { Envelope } from '@/features/people/types'
import { withBlobError } from '@/utils/blobError'

export type NotarizedState = 'not_needed' | 'to_notarize' | 'notarized'

export interface MyAccount {
  documents: Array<{
    id: string
    title: string
    signedAt: string | null
    notarized: NotarizedState
  }>
  pay: Array<{
    id: string
    label: string
    startsOn: string
    createdByName: string | null
  }>
  performance: Array<{
    id: string
    cycleName: string
    rating: number | null
    ratingName: string | null
    reviewerName: string
    sentAt: string
  }>
}

export interface FormerRecord {
  staffId: string
  companyName: string
  jobTitle: string
  startDate: string
  endDate: string
  retentionMonths: number
  keptUntil: string
  erased: boolean
  documents: Array<{ id: string; title: string; signedAt: string | null }>
}

export const myAccountKey = (staffId: string) =>
  `${MY_WORK_KEY}/${staffId}/account`

export const FORMER_RECORDS_KEY = `${MY_WORK_KEY}/former`

export const fetchMyAccount = (staffId: string) =>
  httpClient
    .get<Envelope<MyAccount>>(myAccountKey(staffId))
    .then((response) => response.data.data)

export const fetchFormerRecords = () =>
  httpClient
    .get<Envelope<{ records: FormerRecord[] }>>(FORMER_RECORDS_KEY)
    .then((response) => response.data.data.records)

export const downloadFormerDocument = (documentId: string) =>
  withBlobError(
    httpClient.get<Blob>(`${FORMER_RECORDS_KEY}/documents/${documentId}/pdf`, {
      responseType: 'blob',
    }),
  )

export const downloadPerformanceSummary = (staffId: string) =>
  withBlobError(
    httpClient.get<Blob>(
      `${FORMER_RECORDS_KEY}/${staffId}/performance-summary`,
      { responseType: 'blob' },
    ),
  )
