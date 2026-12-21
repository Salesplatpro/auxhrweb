import { httpClient } from '@/features/auth/services/httpClient'

import {
  JobRole,
  LadderState,
  LineImportResult,
  LineImportRow,
  OrganogramConfirmResult,
  OrganogramDraft,
  OrganogramRowChange,
  OrgBranch,
  OrgBranchQuery,
  OrgSearchResult,
  ProposedLevel,
  ReportingLine,
  RoleAndLinesPayload,
  RoleJobDescription,
  Vacancy,
  VacancyJob,
  VacancyPayload,
} from '../structureTypes'
import { Envelope, PeopleImportJob } from '../types'
import { toQueryString } from './peopleService'

const AI_TIMEOUT = { timeout: 120_000 }

export const structureBase = (organizationId: string) =>
  `/organizations/${organizationId}/structure`

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

export const ladderKey = (organizationId: string) =>
  `${structureBase(organizationId)}/levels`

export const fetchLadder = (organizationId: string) =>
  unwrap<LadderState>(httpClient.get(ladderKey(organizationId)))

export const saveLadder = (
  organizationId: string,
  input: {
    levels: ProposedLevel[]
    ladderVersion: number
    fromScratch?: boolean
  },
) =>
  unwrap<LadderState & { applied: boolean }>(
    httpClient.put(ladderKey(organizationId), input),
  )

export const acknowledgeExpertBuilder = (organizationId: string) =>
  unwrap<LadderState>(
    httpClient.post(`${ladderKey(organizationId)}/expert-acknowledgement`, {
      acknowledged: true,
    }),
  )

export const approveLadderChange = (organizationId: string, changeId: string) =>
  unwrap<LadderState>(
    httpClient.post(`${ladderKey(organizationId)}/changes/${changeId}/approve`),
  )

export const rejectLadderChange = (
  organizationId: string,
  changeId: string,
  reason: string,
) =>
  unwrap<LadderState>(
    httpClient.post(`${ladderKey(organizationId)}/changes/${changeId}/reject`, {
      reason,
    }),
  )

export const ROLE_PAGE = 100

export const rolesKey = (organizationId: string) =>
  `${structureBase(organizationId)}/roles?limit=${ROLE_PAGE}`

export const fetchRoles = (organizationId: string) =>
  unwrap<{ roles: JobRole[]; total: number }>(
    httpClient.get(rolesKey(organizationId)),
  )

export const roleDescriptionKey = (organizationId: string, roleId: string) =>
  `${structureBase(organizationId)}/roles/${roleId}/job-description`

export const fetchRoleDescription = (key: string) =>
  unwrap<{ description: RoleJobDescription | null }>(httpClient.get(key)).then(
    (data) => data.description,
  )

export const draftRoleDescription = (organizationId: string, roleId: string) =>
  unwrap<{ body: string }>(
    httpClient.post(`${roleDescriptionKey(organizationId, roleId)}/draft`),
  ).then((data) => data.body)

export const saveRoleDescription = (
  organizationId: string,
  roleId: string,
  body: string,
  version: number | null,
) =>
  unwrap<{ description: RoleJobDescription }>(
    httpClient.put(roleDescriptionKey(organizationId, roleId), {
      body,
      version,
    }),
  ).then((data) => data.description)

export const approveRoleDescription = (
  organizationId: string,
  roleId: string,
  version: number,
) =>
  unwrap<{ description: RoleJobDescription }>(
    httpClient.post(`${roleDescriptionKey(organizationId, roleId)}/approve`, {
      version,
    }),
  ).then((data) => data.description)

export const roleDescriptionForJobKey = (
  organizationId: string,
  jobId: string,
) => `${structureBase(organizationId)}/jobs/${jobId}/role-description`

export const fetchRoleDescriptionForJob = (key: string) =>
  unwrap<{ description: { roleTitle: string; body: string } | null }>(
    httpClient.get(key),
  ).then((data) => data.description)

export const linesKey = (organizationId: string, staffId: string) =>
  `${structureBase(organizationId)}/staff/${staffId}/reporting-lines`

export const fetchLines = (organizationId: string, staffId: string) =>
  unwrap<{ lines: ReportingLine[] }>(
    httpClient.get(linesKey(organizationId, staffId)),
  ).then((data) => data.lines)

export const saveRoleAndLines = (
  organizationId: string,
  staffId: string,
  payload: RoleAndLinesPayload,
) =>
  unwrap<{ lines: ReportingLine[] }>(
    httpClient.put(
      `${structureBase(organizationId)}/staff/${staffId}/role-and-lines`,
      payload,
    ),
  ).then((data) => data.lines)

export const branchKey = (organizationId: string, query: OrgBranchQuery) =>
  `${structureBase(organizationId)}/org-chart/branch?${toQueryString({
    parentId: query.parentId ?? '',
    departmentId: query.departmentId ?? '',
    levelId: query.levelId ?? '',
    limit: query.limit,
    offset: query.offset,
  })}`

export const fetchBranch = (organizationId: string, query: OrgBranchQuery) =>
  unwrap<OrgBranch>(httpClient.get(branchKey(organizationId, query)))

export const searchOrgChart = (organizationId: string, q: string) =>
  unwrap<{ people: OrgSearchResult[] }>(
    httpClient.get(`${structureBase(organizationId)}/org-chart/search`, {
      params: { q },
    }),
  ).then((data) => data.people)

export const checkLines = (organizationId: string, rows: LineImportRow[]) =>
  unwrap<LineImportResult>(
    httpClient.post(
      `${structureBase(organizationId)}/reporting-lines/import/check`,
      { rows },
    ),
  )

export const startLineImport = (
  organizationId: string,
  rows: LineImportRow[],
) =>
  unwrap<{ job: PeopleImportJob }>(
    httpClient.post(
      `${structureBase(organizationId)}/reporting-lines/import/jobs`,
      { rows },
    ),
  ).then((data) => data.job)

export const lineImportJobKey = (organizationId: string, jobId: string) =>
  `${structureBase(organizationId)}/reporting-lines/import/jobs/${jobId}`

export const linkableJobsKey = (organizationId: string) =>
  `${structureBase(organizationId)}/vacancies/job-posts`

export const fetchLinkableJobs = (organizationId: string) =>
  unwrap<{ jobs: VacancyJob[] }>(
    httpClient.get(linkableJobsKey(organizationId)),
  ).then((data) => data.jobs)

export const createVacancy = (
  organizationId: string,
  payload: VacancyPayload,
) =>
  unwrap<{ vacancy: Vacancy }>(
    httpClient.post(`${structureBase(organizationId)}/vacancies`, payload),
  ).then((data) => data.vacancy)

export const deleteVacancy = (organizationId: string, vacancyId: string) =>
  unwrap<undefined>(
    httpClient.delete(
      `${structureBase(organizationId)}/vacancies/${vacancyId}`,
    ),
  )

export const organogramKey = (organizationId: string) =>
  `${structureBase(organizationId)}/organogram`

export const fetchOrganogram = (organizationId: string) =>
  unwrap<{ draft: OrganogramDraft | null }>(
    httpClient.get(organogramKey(organizationId)),
  ).then((data) => data.draft)

export const uploadOrganogram = (organizationId: string, file: File) => {
  const form = new FormData()
  form.append('file', file)
  return unwrap<{ draft: OrganogramDraft }>(
    httpClient.post(organogramKey(organizationId), form, AI_TIMEOUT),
  ).then((data) => data.draft)
}

export const updateOrganogramRow = (
  organizationId: string,
  rowKey: string,
  change: OrganogramRowChange,
) =>
  unwrap<{ draft: OrganogramDraft }>(
    httpClient.patch(`${organogramKey(organizationId)}/rows/${rowKey}`, change),
  ).then((data) => data.draft)

export const confirmOrganogram = (organizationId: string, version: number) =>
  unwrap<OrganogramConfirmResult>(
    httpClient.post(`${organogramKey(organizationId)}/confirm`, { version }),
  )

export const discardOrganogram = (organizationId: string) =>
  unwrap<undefined>(httpClient.delete(organogramKey(organizationId)))
