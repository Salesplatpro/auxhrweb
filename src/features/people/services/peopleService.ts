import { httpClient } from '@/features/auth/services/httpClient'
import type { AuthUser } from '@/features/auth/types'
import { withBlobError } from '@/utils/blobError'
import { downloadBlobResponse } from '@/utils/downloadBlob'

import {
  AccessLogData,
  AccessLogEntry,
  AccessLogQuery,
  AdviceItem,
  Benefit,
  BenefitPayload,
  ChecklistTask,
  CommissionPlan,
  CommissionPlanPayload,
  CompanyProfile,
  CompletionRequest,
  CompletionReviewResult,
  CreateStaffPayload,
  CreateStaffResult,
  DevelopmentChange,
  DevelopmentItem,
  DevelopmentPayload,
  DocumentCheck,
  DocumentDraft,
  DocumentFields,
  DocumentPreview,
  DocumentTemplate,
  EfficiencyTip,
  EndReason,
  Envelope,
  Goal,
  GoalPayload,
  GoalReport,
  GoalReportsData,
  HeadcountCost,
  HeadcountMonths,
  HrAssignee,
  ImportRowResult,
  ImportStaffRow,
  InviteStaffResult,
  JobDescription,
  JoinedStaff,
  LeadershipDigest,
  LeadershipView,
  ManagedPerformance,
  MyPerformance,
  MyStaffInvite,
  MyTeamData,
  MyWorkRecord,
  PayData,
  PayPackagePayload,
  PayPeriod,
  PeopleAccess,
  PeopleImportJob,
  QuarterGoal,
  QuarterGoalPayload,
  QuarterlyReviewData,
  SendDocumentResult,
  ShareGrant,
  ShareGrantPayload,
  SignedCopy,
  SigningDocument,
  StaffActivity,
  StaffDocument,
  StaffErasure,
  StaffExportRow,
  StaffInvitePreview,
  StaffListData,
  StaffListQuery,
  StaffMember,
  StaffOption,
  TaskOwner,
  TeamMemberDetails,
  UpdateStaffPayload,
  WeeklyReport,
} from '../types'

export const staffBase = (organizationId: string) =>
  `/organizations/${organizationId}/staff`

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

const compact = (params: Record<string, string | number>) =>
  Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== 0),
  )

export const toQueryString = (params: Record<string, string | number>) =>
  new URLSearchParams(
    Object.entries(compact(params)).map(([key, value]) => [key, String(value)]),
  ).toString()

export const fetchPeopleAccess = (organizationId: string) =>
  unwrap<{ access: PeopleAccess }>(
    httpClient.get(`${staffBase(organizationId)}/access`),
  ).then((data) => data.access)

const ACCESS_LOG_EXPORT_PAGE = 100

export const fetchAccessLogRows = async (
  organizationId: string,
  query: Omit<AccessLogQuery, 'limit' | 'offset'>,
) => {
  const rows: AccessLogEntry[] = []
  for (;;) {
    const page = await fetchAccessLog(organizationId, {
      ...query,
      limit: ACCESS_LOG_EXPORT_PAGE,
      offset: rows.length,
    })
    rows.push(...page.items)
    if (page.items.length === 0 || rows.length >= page.total) return rows
  }
}

export const requestPeopleAccess = (organizationId: string) =>
  unwrap<undefined>(
    httpClient.post(`${staffBase(organizationId)}/access-request`),
  )

export const fetchHrAssignees = (organizationId: string, staffId: string) =>
  unwrap<{ assignees: HrAssignee[] }>(
    httpClient.get(`${staffBase(organizationId)}/${staffId}/hr`),
  ).then((data) => data.assignees)

export const fetchAssignedStaffIds = (
  organizationId: string,
  assigneeUserId: string,
) =>
  unwrap<{ assignedStaffIds: string[] }>(
    httpClient.get(`${staffBase(organizationId)}/hr-assignments`, {
      params: { assigneeUserId },
    }),
  ).then((data) => data.assignedStaffIds)

export const saveHrAssignments = (
  organizationId: string,
  input: { assigneeUserId: string; add: string[]; remove: string[] },
) =>
  unwrap<{ assignedStaffIds: string[] }>(
    httpClient.put(`${staffBase(organizationId)}/hr-assignments`, input),
  ).then((data) => data.assignedStaffIds)

export const fetchStaffList = (organizationId: string, query: StaffListQuery) =>
  unwrap<StaffListData>(
    httpClient.get(staffBase(organizationId), {
      params: compact({ ...query }),
    }),
  )

export const fetchStaffOptions = (
  organizationId: string,
  includeEnded: boolean,
) =>
  unwrap<{ options: StaffOption[] }>(
    httpClient.get(`${staffBase(organizationId)}/options`, {
      params: includeEnded ? { includeEnded: true } : undefined,
    }),
  ).then((data) => data.options)

export const createStaff = (
  organizationId: string,
  payload: CreateStaffPayload,
) =>
  unwrap<CreateStaffResult>(httpClient.post(staffBase(organizationId), payload))

export const fetchStaffMember = (organizationId: string, staffId: string) =>
  unwrap<{ staff: StaffMember }>(
    httpClient.get(`${staffBase(organizationId)}/${staffId}`),
  ).then((data) => data.staff)

export const updateStaff = (
  organizationId: string,
  staffId: string,
  payload: UpdateStaffPayload,
) =>
  unwrap<{ staff: StaffMember }>(
    httpClient.patch(`${staffBase(organizationId)}/${staffId}`, payload),
  ).then((data) => data.staff)

/** N7: the outcomes not met and HR's own words, recorded when a hire ends inside the window. */
export interface EndRecord {
  unmetOutcomeIds: string[]
  note: string | null
}

export const eraseStaffRecords = (
  organizationId: string,
  staffId: string,
  dryRun: boolean,
) =>
  unwrap<StaffErasure>(
    httpClient.post(`${staffBase(organizationId)}/${staffId}/erase`, {
      dryRun,
    }),
  )

export const endStaff = (
  organizationId: string,
  staffId: string,
  endDate: string,
  reason: EndReason | null,
  record?: EndRecord,
) =>
  unwrap<{ staff: StaffMember }>(
    httpClient.post(`${staffBase(organizationId)}/${staffId}/end`, {
      endDate,
      reason,
      ...record,
    }),
  ).then((data) => data.staff)

export const inviteStaff = (organizationId: string, staffId: string) =>
  unwrap<InviteStaffResult>(
    httpClient.post(`${staffBase(organizationId)}/${staffId}/invite`),
  )

export const fetchStaffActivity = (organizationId: string, staffId: string) =>
  unwrap<{ activities: StaffActivity[] }>(
    httpClient.get(`${staffBase(organizationId)}/${staffId}/activity`),
  ).then((data) => data.activities)

export const fetchAccessLog = (organizationId: string, query: AccessLogQuery) =>
  unwrap<AccessLogData>(
    httpClient.get(`${staffBase(organizationId)}/access-log`, {
      params: compact({ ...query }),
    }),
  )

export const fetchStaffInvitePreview = (token: string) =>
  unwrap<{ invite: StaffInvitePreview }>(
    httpClient.get(`/staff-invites/${token}`),
  ).then((data) => data.invite)

export const acceptStaffInvite = (token: string) =>
  unwrap<{ joined: JoinedStaff }>(
    httpClient.post(`/staff-invites/${token}/accept`),
  ).then((data) => data.joined)

export const joinStaffWithPassword = (token: string, password: string) =>
  unwrap<{ user: AuthUser; token: string; joined: JoinedStaff }>(
    httpClient.post(`/staff-invites/${token}/password`, { password }),
  )

export const MY_STAFF_INVITES_KEY = '/staff-invites/mine'

export const fetchMyStaffInvites = () =>
  unwrap<{ invites: MyStaffInvite[] }>(
    httpClient.get(MY_STAFF_INVITES_KEY),
  ).then((data) => data.invites)

export const acceptMyStaffInvite = (staffId: string) =>
  unwrap<{ joined: JoinedStaff }>(
    httpClient.post(`${MY_STAFF_INVITES_KEY}/${staffId}/accept`),
  ).then((data) => data.joined)

export const fetchPay = (organizationId: string, staffId: string) =>
  unwrap<PayData>(httpClient.get(`${staffBase(organizationId)}/${staffId}/pay`))

export const savePay = (
  organizationId: string,
  staffId: string,
  payload: PayPackagePayload,
) =>
  unwrap<PayData>(
    httpClient.put(`${staffBase(organizationId)}/${staffId}/pay`, payload),
  )

export const addShareGrant = (
  organizationId: string,
  staffId: string,
  payload: ShareGrantPayload,
) =>
  unwrap<{ grant: ShareGrant }>(
    httpClient.post(
      `${staffBase(organizationId)}/${staffId}/share-grants`,
      payload,
    ),
  ).then((data) => data.grant)

export const deleteShareGrant = (
  organizationId: string,
  staffId: string,
  grantId: string,
) =>
  httpClient.delete(
    `${staffBase(organizationId)}/${staffId}/share-grants/${grantId}`,
  )

export const fetchBenefits = (organizationId: string) =>
  unwrap<{ benefits: Benefit[] }>(
    httpClient.get(`${staffBase(organizationId)}/benefits`),
  ).then((data) => data.benefits)

export const createBenefit = (
  organizationId: string,
  payload: BenefitPayload,
) =>
  unwrap<{ benefit: Omit<Benefit, 'givenTo'> }>(
    httpClient.post(`${staffBase(organizationId)}/benefits`, payload),
  ).then((data) => data.benefit)

export const updateBenefit = (
  organizationId: string,
  benefitId: string,
  payload: BenefitPayload,
) =>
  unwrap<{ benefit: Omit<Benefit, 'givenTo'> }>(
    httpClient.patch(
      `${staffBase(organizationId)}/benefits/${benefitId}`,
      payload,
    ),
  ).then((data) => data.benefit)

export const deleteBenefit = (organizationId: string, benefitId: string) =>
  httpClient.delete(`${staffBase(organizationId)}/benefits/${benefitId}`)

type SavedCommissionPlan = Omit<
  CommissionPlan,
  'needsBands' | 'peopleCount' | 'people'
>

export const fetchCommissionPlans = (organizationId: string) =>
  unwrap<{ plans: CommissionPlan[] }>(
    httpClient.get(`${staffBase(organizationId)}/commission-plans`),
  ).then((data) => data.plans)

export const createCommissionPlan = (
  organizationId: string,
  payload: CommissionPlanPayload,
) =>
  unwrap<{ plan: SavedCommissionPlan }>(
    httpClient.post(`${staffBase(organizationId)}/commission-plans`, payload),
  ).then((data) => data.plan)

export const updateCommissionPlan = (
  organizationId: string,
  planId: string,
  payload: CommissionPlanPayload,
) =>
  unwrap<{ plan: SavedCommissionPlan }>(
    httpClient.put(
      `${staffBase(organizationId)}/commission-plans/${planId}`,
      payload,
    ),
  ).then((data) => data.plan)

export const deleteCommissionPlan = (organizationId: string, planId: string) =>
  httpClient.delete(`${staffBase(organizationId)}/commission-plans/${planId}`)

export interface CompanyPayRow {
  staffId: string
  fullName: string
  jobTitle: string
  department: string | null
  currency: string | null
  period: PayPeriod | null
  baseSalary: number | null
  startsOn: string | null
}

export const payListKey = (organizationId: string) =>
  `${staffBase(organizationId)}/pay`

export const fetchPayList = (organizationId: string) =>
  unwrap<{ rows: CompanyPayRow[] }>(
    httpClient.get(payListKey(organizationId)),
  ).then((data) => data.rows)

export const fetchHeadcountCost = (
  organizationId: string,
  months: HeadcountMonths,
) =>
  unwrap<HeadcountCost>(
    httpClient.get(`${staffBase(organizationId)}/headcount-cost`, {
      params: { months },
    }),
  )

export const fetchStaffDocuments = (organizationId: string, staffId: string) =>
  unwrap<{ documents: StaffDocument[] }>(
    httpClient.get(`${staffBase(organizationId)}/${staffId}/documents`),
  ).then((data) => data.documents)

export const previewStaffDocument = (
  organizationId: string,
  staffId: string,
  template: DocumentTemplate,
) =>
  unwrap<{ preview: DocumentPreview }>(
    httpClient.get(
      `${staffBase(organizationId)}/${staffId}/documents/preview`,
      {
        params: { template },
      },
    ),
  ).then((data) => data.preview)

export const saveStaffDocumentDraft = (
  organizationId: string,
  staffId: string,
  template: DocumentTemplate,
  fields: DocumentFields,
) =>
  unwrap<DocumentDraft>(
    httpClient.post(`${staffBase(organizationId)}/${staffId}/documents`, {
      template,
      ...fields,
    }),
  )

export const fetchStaffDocument = (
  organizationId: string,
  staffId: string,
  documentId: string,
) =>
  unwrap<DocumentDraft>(
    httpClient.get(
      `${staffBase(organizationId)}/${staffId}/documents/${documentId}`,
    ),
  )

export const sendStaffDocumentDraft = (
  organizationId: string,
  staffId: string,
  documentId: string,
) =>
  unwrap<SendDocumentResult>(
    httpClient.post(
      `${staffBase(organizationId)}/${staffId}/documents/${documentId}/send`,
    ),
  )

export const deleteStaffDocumentDraft = (
  organizationId: string,
  staffId: string,
  documentId: string,
) =>
  unwrap<Record<string, never>>(
    httpClient.delete(
      `${staffBase(organizationId)}/${staffId}/documents/${documentId}`,
    ),
  )

export const resendStaffDocument = (
  organizationId: string,
  staffId: string,
  documentId: string,
) =>
  unwrap<SendDocumentResult>(
    httpClient.post(
      `${staffBase(organizationId)}/${staffId}/documents/${documentId}/resend`,
    ),
  )

export const downloadStaffDocument = (
  organizationId: string,
  staffId: string,
  documentId: string,
) =>
  withBlobError(
    httpClient.get<Blob>(
      `${staffBase(organizationId)}/${staffId}/documents/${documentId}/pdf`,
      { responseType: 'blob' },
    ),
  )

export const retryDocumentCopy = (
  organizationId: string,
  staffId: string,
  documentId: string,
) =>
  unwrap<{ document: StaffDocument }>(
    httpClient.post(
      `${staffBase(
        organizationId,
      )}/${staffId}/documents/${documentId}/finalize`,
    ),
  ).then((data) => data.document)

export const checkSignedDocumentCode = (
  documentId: string,
  checkCode: string,
) =>
  unwrap<{ check: DocumentCheck }>(
    httpClient.post('/document-checks', { documentId, checkCode }),
  ).then((data) => data.check)

export const checkSignedDocumentFile = (file: File) => {
  const body = new FormData()
  body.append('file', file)
  return unwrap<{ check: DocumentCheck }>(
    httpClient.post('/document-checks/file', body),
  ).then((data) => data.check)
}

export const declineDocumentWithLink = (token: string) =>
  unwrap<Record<string, never>>(
    httpClient.post(`/staff-documents/${token}/decline`),
  ).then(() => undefined)

export const declineMyDocument = (documentId: string) =>
  unwrap<Record<string, never>>(
    httpClient.post(`/my-work/documents/${documentId}/decline`),
  ).then(() => undefined)

export const fetchSigningDocument = (token: string) =>
  unwrap<{ document: SigningDocument }>(
    httpClient.get(`/staff-documents/${token}`),
  ).then((data) => data.document)

export const signDocumentWithLink = (token: string, fullName: string) =>
  unwrap<{ signed: SignedCopy }>(
    httpClient.post(`/staff-documents/${token}/sign`, {
      fullName,
      agree: true,
    }),
  ).then((data) => data.signed)

export const fetchChecklist = (organizationId: string, staffId: string) =>
  unwrap<{ tasks: ChecklistTask[] }>(
    httpClient.get(`${staffBase(organizationId)}/${staffId}/checklist`),
  ).then((data) => data.tasks)

export const addChecklistTask = (
  organizationId: string,
  staffId: string,
  task: {
    title: string
    dueOn: string | null
    description?: string | null
    owner?: TaskOwner | null
  },
) =>
  unwrap<{ task: ChecklistTask }>(
    httpClient.post(`${staffBase(organizationId)}/${staffId}/checklist`, task),
  ).then((data) => data.task)

export const deleteChecklistTask = (
  organizationId: string,
  staffId: string,
  taskId: string,
) =>
  httpClient.delete(
    `${staffBase(organizationId)}/${staffId}/checklist/${taskId}`,
  )

const documentPath = (
  organizationId: string,
  staffId: string,
  documentId: string,
) => `${staffBase(organizationId)}/${staffId}/documents/${documentId}`

export const setDocumentNotarization = (
  organizationId: string,
  staffId: string,
  documentId: string,
  needsNotarization: boolean,
) =>
  unwrap<{ document: StaffDocument }>(
    httpClient.patch(documentPath(organizationId, staffId, documentId), {
      needsNotarization,
    }),
  ).then((data) => data.document)

export const uploadNotarizedScan = (
  organizationId: string,
  staffId: string,
  documentId: string,
  file: File,
) => {
  const form = new FormData()
  form.append('file', file)
  return unwrap<{ document: StaffDocument }>(
    httpClient.post(
      `${documentPath(organizationId, staffId, documentId)}/notarized-scan`,
      form,
    ),
  ).then((data) => data.document)
}

export const downloadNotarizedScan = (
  organizationId: string,
  staffId: string,
  documentId: string,
) =>
  withBlobError(
    httpClient.get<Blob>(
      `${documentPath(organizationId, staffId, documentId)}/notarized-scan`,
      { responseType: 'blob' },
    ),
  )

export const checkStaffImport = (
  organizationId: string,
  rows: ImportStaffRow[],
) =>
  unwrap<{ rows: ImportRowResult[] }>(
    httpClient.post(`${staffBase(organizationId)}/import/check`, { rows }),
  ).then((data) => data.rows)

export const startStaffImport = (
  organizationId: string,
  rows: ImportStaffRow[],
) =>
  unwrap<{ job: PeopleImportJob }>(
    httpClient.post(`${staffBase(organizationId)}/import/jobs`, { rows }),
  ).then((data) => data.job)

export const staffImportJobKey = (organizationId: string, jobId: string) =>
  `${staffBase(organizationId)}/import/jobs/${jobId}`

export const fetchImportJob = (key: string) =>
  unwrap<{ job: PeopleImportJob }>(httpClient.get(key)).then((data) => data.job)

export const fetchStaffExport = (organizationId: string) =>
  unwrap<{ staff: StaffExportRow[] }>(
    httpClient.get(`${staffBase(organizationId)}/export`),
  ).then((data) => data.staff)

export const fetchCompanyProfile = (organizationId: string) =>
  unwrap<{ profile: CompanyProfile }>(
    httpClient.get(`${staffBase(organizationId)}/company-profile`),
  ).then((data) => data.profile)

export const saveCompanyProfile = (
  organizationId: string,
  profile: CompanyProfile,
) =>
  unwrap<{ profile: CompanyProfile }>(
    httpClient.put(`${staffBase(organizationId)}/company-profile`, profile),
  ).then((data) => data.profile)

export const fillCompanyProfileFromFile = (
  organizationId: string,
  file: File,
) => {
  const form = new FormData()
  form.append('file', file)
  return unwrap<{ profile: CompanyProfile }>(
    httpClient.post(
      `${staffBase(organizationId)}/company-profile/extract`,
      form,
    ),
  ).then((data) => data.profile)
}

export const MY_WORK_KEY = '/my-work'

export const fetchMyWork = () =>
  unwrap<{ records: MyWorkRecord[] }>(httpClient.get(MY_WORK_KEY)).then(
    (data) => data.records,
  )

export const fetchMyPay = (staffId: string) =>
  unwrap<PayData>(httpClient.get(`${MY_WORK_KEY}/${staffId}/pay`))

export const submitCompletionRequest = (staffId: string, form: FormData) =>
  unwrap<{ request: CompletionRequest }>(
    httpClient.post(`${MY_WORK_KEY}/${staffId}/completion-requests`, form),
  ).then((data) => data.request)

export const withdrawCompletionRequest = (staffId: string, requestId: string) =>
  httpClient.delete(
    `${MY_WORK_KEY}/${staffId}/completion-requests/${requestId}`,
  )

const downloadEvidenceFrom = async (
  url: string,
  file: { name: string },
): Promise<void> => {
  const response = await withBlobError(
    httpClient.get(url, { responseType: 'blob' }),
  )
  downloadBlobResponse(response.data as Blob, undefined, file.name)
}

export const downloadMyEvidence = (
  staffId: string,
  requestId: string,
  file: { id: string; name: string },
) =>
  downloadEvidenceFrom(
    `${MY_WORK_KEY}/${staffId}/completion-requests/${requestId}/files/${file.id}`,
    file,
  )

export const goalReportsKey = (base: string, goalId: string) =>
  `${base}/goals/${goalId}/reports`

export const myGoalReportsKey = (staffId: string, goalId: string) =>
  goalReportsKey(`${MY_WORK_KEY}/${staffId}`, goalId)

export const fetchGoalReports = (key: string) =>
  unwrap<GoalReportsData>(httpClient.get(key))

export const submitGoalReport = (
  staffId: string,
  goalId: string,
  periodStart: string,
  form: FormData,
) =>
  unwrap<{ report: GoalReport }>(
    httpClient.put(`${myGoalReportsKey(staffId, goalId)}/${periodStart}`, form),
  ).then((data) => data.report)

export const saveGoalReportNote = (
  base: string,
  goalId: string,
  report: Pick<GoalReport, 'id' | 'textVersion' | 'noteVersion'>,
  note: string,
) =>
  unwrap<{ report: GoalReport }>(
    httpClient.put(`${goalReportsKey(base, goalId)}/${report.id}/note`, {
      note,
      textVersion: report.textVersion,
      noteVersion: report.noteVersion,
    }),
  ).then((data) => data.report)

/** `reportsKey` is either `goalReportsKey` or `myGoalReportsKey`. */
export const downloadGoalReportFile = (
  reportsKey: string,
  reportId: string,
  file: { id: string; name: string },
) => downloadEvidenceFrom(`${reportsKey}/${reportId}/files/${file.id}`, file)

export const downloadEvidence = (
  base: string,
  requestId: string,
  file: { id: string; name: string },
) =>
  downloadEvidenceFrom(
    `${base}/completion-requests/${requestId}/files/${file.id}`,
    file,
  )

export const approveCompletion = (
  base: string,
  requestId: string,
  input: { version?: number; note: string | null },
) =>
  unwrap<CompletionReviewResult>(
    httpClient.post(`${base}/completion-requests/${requestId}/approve`, input),
  )

export const returnCompletion = (
  base: string,
  requestId: string,
  note: string,
) =>
  unwrap<CompletionReviewResult>(
    httpClient.post(`${base}/completion-requests/${requestId}/return`, {
      note,
    }),
  )

export const completeGoal = (base: string, goalId: string, version: number) =>
  unwrap<CompletionReviewResult>(
    httpClient.post(`${base}/goals/${goalId}/complete`, { version }),
  )

export const reopenGoal = (base: string, goalId: string) =>
  unwrap<CompletionReviewResult>(
    httpClient.post(`${base}/goals/${goalId}/reopen`),
  )

export const fetchScopedTasks = (base: string) =>
  unwrap<{ tasks: ChecklistTask[] }>(httpClient.get(`${base}/tasks`)).then(
    (data) => data.tasks,
  )

export const completeTask = (base: string, taskId: string) =>
  unwrap<CompletionReviewResult>(
    httpClient.post(`${base}/tasks/${taskId}/complete`),
  )

export const reopenTask = (base: string, taskId: string) =>
  unwrap<CompletionReviewResult>(
    httpClient.post(`${base}/tasks/${taskId}/reopen`),
  )

export const fetchMyDocument = (documentId: string) =>
  unwrap<{ document: SigningDocument }>(
    httpClient.get(`${MY_WORK_KEY}/documents/${documentId}`),
  ).then((data) => data.document)

export const downloadMySignedDocument = (documentId: string) =>
  withBlobError(
    httpClient.get<Blob>(`${MY_WORK_KEY}/documents/${documentId}/pdf`, {
      responseType: 'blob',
    }),
  )

export const signMyDocument = (documentId: string, fullName: string) =>
  unwrap<{ signed: SignedCopy }>(
    httpClient.post(`${MY_WORK_KEY}/documents/${documentId}/sign`, {
      fullName,
      agree: true,
    }),
  ).then((data) => data.signed)

/** Longer than the server's own limit, so a slow AI call is reported instead of waiting forever. */
const AI_TIMEOUT = { timeout: 90_000 }

export const hrPerformanceBase = (organizationId: string, staffId: string) =>
  `${staffBase(organizationId)}/${staffId}/performance`

export const teamPerformanceBase = (managerStaffId: string, staffId: string) =>
  `${MY_WORK_KEY}/${managerStaffId}/team/${staffId}`

export const myPerformanceKey = (staffId: string) =>
  `${MY_WORK_KEY}/${staffId}/performance`

export const fetchPerformance = (base: string) =>
  unwrap<{ performance: ManagedPerformance }>(httpClient.get(base)).then(
    (data) => data.performance,
  )

export const fetchMyPerformance = (staffId: string) =>
  unwrap<{ performance: MyPerformance }>(
    httpClient.get(myPerformanceKey(staffId)),
  ).then((data) => data.performance)

export const fetchMyTeam = (managerStaffId: string) =>
  unwrap<MyTeamData>(httpClient.get(`${MY_WORK_KEY}/${managerStaffId}/team`))

export const teamMemberDetailsKey = (managerStaffId: string, staffId: string) =>
  `${teamPerformanceBase(managerStaffId, staffId)}/details`

export const fetchTeamMemberDetails = (
  managerStaffId: string,
  staffId: string,
) =>
  unwrap<TeamMemberDetails>(
    httpClient.get(teamMemberDetailsKey(managerStaffId, staffId)),
  )

export const writeJobDescription = (organizationId: string, staffId: string) =>
  unwrap<{ draft: { body: string } }>(
    httpClient.post(
      `${staffBase(organizationId)}/${staffId}/job-description/write`,
      undefined,
      AI_TIMEOUT,
    ),
  ).then((data) => data.draft)

export const saveJobDescription = (
  organizationId: string,
  staffId: string,
  body: string,
  version: number | null,
) =>
  unwrap<{ jobDescription: JobDescription }>(
    httpClient.put(`${staffBase(organizationId)}/${staffId}/job-description`, {
      body,
      version,
    }),
  ).then((data) => data.jobDescription)

export const addGoal = (base: string, goal: GoalPayload) =>
  unwrap<{ goal: Goal }>(httpClient.post(`${base}/goals`, goal)).then(
    (data) => data.goal,
  )

export const editGoal = (
  base: string,
  goalId: string,
  goal: GoalPayload,
  version: number,
) =>
  unwrap<{ goal: Goal }>(
    httpClient.patch(`${base}/goals/${goalId}`, { ...goal, version }),
  ).then((data) => data.goal)

export const approveGoal = (base: string, goalId: string, version: number) =>
  unwrap<{ goal: Goal }>(
    httpClient.post(`${base}/goals/${goalId}/approve`, { version }),
  ).then((data) => data.goal)

export const approveGoals = (
  base: string,
  goals: { id: string; version: number }[],
) =>
  unwrap<{ goals: Goal[] }>(
    httpClient.post(`${base}/goals/approve`, { goals }),
  ).then((data) => data.goals)

export const removeGoal = (base: string, goalId: string) =>
  httpClient.delete(`${base}/goals/${goalId}`)

export const suggestGoals = (base: string) =>
  unwrap<{ goals: Goal[] }>(
    httpClient.post(`${base}/goals/suggest`, undefined, AI_TIMEOUT),
  ).then((data) => data.goals)

export const setMyGoalProgress = (
  staffId: string,
  goalId: string,
  progress: number,
) =>
  unwrap<{ goal: Goal }>(
    httpClient.patch(`${MY_WORK_KEY}/${staffId}/goals/${goalId}/progress`, {
      progress,
    }),
  ).then((data) => data.goal)

export const fetchReports = (base: string, offset: number, limit = 10) =>
  unwrap<{ items: WeeklyReport[]; total: number }>(
    httpClient.get(`${base}/reports?limit=${limit}&offset=${offset}`),
  )

export const fetchMyReports = (staffId: string, offset: number, limit = 10) =>
  fetchReports(`${MY_WORK_KEY}/${staffId}`, offset, limit)

export const saveReportNote = (
  base: string,
  reportId: string,
  note: string,
  textVersion: number,
  noteVersion: number,
) =>
  unwrap<{ report: WeeklyReport }>(
    httpClient.put(`${base}/reports/${reportId}/note`, {
      note,
      textVersion,
      noteVersion,
    }),
  ).then((data) => data.report)

export const requestMyAdvice = (staffId: string, reportId: string) =>
  unwrap<{ report: WeeklyReport }>(
    httpClient.post(
      `${MY_WORK_KEY}/${staffId}/reports/${reportId}/advice`,
      undefined,
      AI_TIMEOUT,
    ),
  ).then((data) => data.report)

export const answerMyAdvice = (
  staffId: string,
  reportId: string,
  index: number,
  state: 'helpful' | 'dismissed',
) =>
  unwrap<{ advice: string[] | null; adviceItems: AdviceItem[] | null }>(
    httpClient.post(
      `${MY_WORK_KEY}/${staffId}/reports/${reportId}/advice/${index}`,
      { state },
    ),
  )

export const addDevelopmentItem = (base: string, item: DevelopmentPayload) =>
  unwrap<{ item: DevelopmentItem }>(
    httpClient.post(`${base}/development`, item),
  ).then((data) => data.item)

export const editDevelopmentItem = (
  base: string,
  item: DevelopmentItem,
  status: DevelopmentItem['status'],
) =>
  unwrap<{ item: DevelopmentItem }>(
    httpClient.patch(`${base}/development/${item.id}`, {
      weakArea: item.weakArea,
      action: item.action,
      dueOn: item.dueOn,
      yearGoal: item.yearGoal,
      status,
      version: item.version,
    }),
  ).then((data) => data.item)

export const removeDevelopmentItem = (base: string, itemId: string) =>
  httpClient.delete(`${base}/development/${itemId}`)

export const suggestDevelopmentItems = (base: string) =>
  unwrap<{ items: DevelopmentItem[] }>(
    httpClient.post(`${base}/development/suggest`, undefined, AI_TIMEOUT),
  ).then((data) => data.items)

export const setMyDevelopmentDone = (
  staffId: string,
  itemId: string,
  done: boolean,
) =>
  unwrap<{ item: DevelopmentItem }>(
    httpClient.patch(`${MY_WORK_KEY}/${staffId}/development/${itemId}`, {
      done,
    }),
  ).then((data) => data.item)

export const addMyDevelopmentItem = (
  staffId: string,
  item: DevelopmentPayload,
) =>
  unwrap<{ item: DevelopmentItem }>(
    httpClient.post(`${MY_WORK_KEY}/${staffId}/development`, item),
  ).then((data) => data.item)

export const setMyDevelopmentProgress = (
  staffId: string,
  itemId: string,
  progress: number,
) =>
  unwrap<{ item: DevelopmentItem }>(
    httpClient.patch(
      `${MY_WORK_KEY}/${staffId}/development/${itemId}/progress`,
      { progress },
    ),
  ).then((data) => data.item)

export const agreeDevelopmentItem = (base: string, itemId: string) =>
  unwrap<{ item: DevelopmentItem }>(
    httpClient.post(`${base}/development/${itemId}/agree`),
  ).then((data) => data.item)

export const fetchDevelopmentChanges = (base: string) =>
  unwrap<{ changes: DevelopmentChange[] }>(
    httpClient.get(`${base}/development/changes`),
  ).then((data) => data.changes)

export const requestEfficiencyTip = (base: string) =>
  unwrap<{ tip: EfficiencyTip }>(
    httpClient.post(`${base}/efficiency-tip`, undefined, AI_TIMEOUT),
  ).then((data) => data.tip)

export const quarterlyReviewKey = (organizationId: string, quarter: string) =>
  `${staffBase(organizationId)}/quarterly-review?quarter=${quarter}`

export const fetchQuarterlyReview = (organizationId: string, quarter: string) =>
  unwrap<QuarterlyReviewData>(
    httpClient.get(quarterlyReviewKey(organizationId, quarter)),
  )

export const leadershipViewKey = (
  organizationId: string,
  departmentId?: string,
) =>
  `${staffBase(organizationId)}/leadership${
    departmentId ? `?departmentId=${departmentId}` : ''
  }`

export const fetchLeadershipView = (
  organizationId: string,
  departmentId?: string,
) =>
  unwrap<LeadershipView>(
    httpClient.get(leadershipViewKey(organizationId, departmentId)),
  )

export const saveLeadershipDigest = (
  organizationId: string,
  weekday: number | null,
) =>
  unwrap<{ digest: LeadershipDigest | null }>(
    httpClient.put(
      `${leadershipViewKey(organizationId)}/digest`,
      weekday === null ? {} : { weekday },
    ),
  )

export const saveQuarterGoal = (
  organizationId: string,
  payload: QuarterGoalPayload,
) =>
  unwrap<{ goal: QuarterGoal }>(
    httpClient.put(
      `${staffBase(organizationId)}/quarterly-review/goal`,
      payload,
    ),
  ).then((data) => data.goal)
