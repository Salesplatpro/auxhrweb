export type GoalScope = 'company' | 'department' | 'team' | 'self'

export interface LevelSettings {
  name: string
  canHaveReports: boolean
  goalScope: GoalScope
  fullBranchVisibility: boolean
  aiAdvice: boolean
}

export interface ProposedLevel extends LevelSettings {
  id: string | null
}

export interface LevelRow extends LevelSettings {
  id: string
  rank: number
  roleCount: number
  peopleCount: number
}

export type LevelChangeKind =
  | 'added'
  | 'renamed'
  | 'changed'
  | 'reordered'
  | 'removed'

export interface LevelChangeLine {
  kind: LevelChangeKind
  text: string
}

export interface PendingLadderChange {
  id: string
  requestedByName: string
  createdAt: string
  summary: LevelChangeLine[]
  proposed: ProposedLevel[]
}

export interface LadderState {
  levels: LevelRow[]
  defaults: LevelSettings[]
  ladderVersion: number
  isDefault: boolean
  isOwner: boolean
  expertAcknowledgedAt: string | null
  pendingChange: PendingLadderChange | null
}

export interface JobRole {
  id: string
  title: string
  departmentId: string | null
  departmentName: string | null
  levelId: string
  levelName: string
  levelRank: number
  peopleCount: number
  version: number
}

export interface RoleJobDescription {
  body: string
  version: number
  updatedByName: string
  updatedAt: string
  status: 'draft' | 'approved'
  approvedByName: string | null
  approvedAt: string | null
}

export type ReportingLineType = 'primary' | 'dotted'

export interface ReportingLine {
  id: string
  type: ReportingLineType
  managerId: string
  managerName: string
  startsOn: string
  endsOn: string | null
  overrideReason: string | null
  reason: string | null
  action: 'added' | 'edited'
  current: boolean
  authorName: string
  createdAt: string
}

export interface RoleAndLinesPayload {
  jobRoleId: string | null
  department?: string | null
  primaryManagerId: string | null
  dottedManagerId: string | null
  startsOn?: string
  reason?: string | null
  overrideReason?: string | null
}

export interface VacancyJob {
  id: string
  title: string
  status: string
  applicants: number
}

export interface Vacancy {
  id: string
  roleId: string
  roleTitle: string
  departmentId: string | null
  departmentName: string | null
  levelId: string
  levelName: string
  levelRank: number
  reportsToId: string | null
  reportsToName: string | null
  job: VacancyJob | null
  createdByName: string
  createdAt: string
}

export interface VacancyPayload {
  jobRoleId: string
  reportsToStaffId: string | null
  jobId: string | null
}

export interface OrgCard {
  id: string
  fullName: string
  jobTitle: string
  department: string | null
  roleTitle: string | null
  levelName: string | null
  levelRank: number | null
  managerId: string | null
  managerLeft: boolean
  dotted: boolean
  directReports: number
  dottedReports: number
  dottedManagerName: string | null
  teams: number
  peopleBelow: number
}

export interface OrgBranch {
  people: OrgCard[]
  total: number
  vacancies: Vacancy[]
}

export interface OrgBranchQuery {
  parentId?: string
  departmentId?: string
  levelId?: string
  limit: number
  offset: number
}

export interface OrgSearchResult extends OrgCard {
  path: string[]
}

export interface LineImportRow {
  person: string
  manager: string
}

export interface LineImportResult {
  rowsRead: number
  ready: number
  problems: Array<{ row: number; person: string; problem: string }>
  imported: number | null
  unchanged: number | null
}

export type OrganogramRowStatus = 'matched' | 'check'

export interface OrganogramRow {
  key: string
  name: string
  title: string | null
  staffId: string | null
  staffName: string | null
  levelId: string | null
  levelName: string | null
  managerStaffId: string | null
  managerStaffName: string | null
  managerName: string | null
  needsCheck: boolean
  status: OrganogramRowStatus
}

export interface OrganogramDraft {
  id: string
  fileName: string
  fileSize: number
  mimeType: string
  uploadedAt: string
  uploadedByName: string
  version: number
  rows: OrganogramRow[]
  peopleFound: number
  linesToCheck: number
  levelsFound: number
  levelsMatched: number
}

export interface OrganogramRowChange {
  version: number
  staffId?: string | null
  levelId?: string | null
  managerStaffId?: string | null
}

export interface OrganogramConfirmResult {
  applied: number
  skipped: Array<{ name: string; problem: string }>
}
