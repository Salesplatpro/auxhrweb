export type GoalFramework = 'kpi' | 'okr' | 'bsc'
export type GoalScope = 'company' | 'department' | 'team' | 'self'
export type GoalPerspective =
  | 'financial'
  | 'customer'
  | 'internal_process'
  | 'learning_and_growth'
export type GoalVisibility = 'public' | 'private'
export type CycleGoalStatus = 'draft' | 'submitted' | 'returned' | 'approved'
export type TrackStatus = 'on_track' | 'at_risk' | 'behind'

export type RecommendationAnswers = Record<string, string>

export interface FrameworkRecommendation {
  answers: RecommendationAnswers
  framework: GoalFramework
  runnerUp: GoalFramework
  reason: string
  answersUsed: string[]
}

export interface GoalCycle {
  id: string
  name: string
  startsOn: string
  endsOn: string
  framework: GoalFramework
  wholeCompany: boolean
  status: 'draft' | 'active' | 'closed'
  finished: boolean
  departments: { id: string; name: string }[]
  overrides: {
    departmentId: string
    departmentName: string
    framework: GoalFramework
  }[]
  recommendation: FrameworkRecommendation | null
  version: number
  copiedFromId: string | null
  createdByName: string
  startedAt: string | null
  closedAt: string | null
}

export interface CycleInput {
  name: string
  startsOn: string
  endsOn: string
  framework: GoalFramework
  wholeCompany: boolean
  departmentIds: string[]
  overrides: { departmentId: string; framework: GoalFramework }[]
  answers: RecommendationAnswers | null
}

export interface GoalTreeRow {
  id: string
  title: string
  scope: GoalScope
  depth: number
  parentGoalId: string | null
  ownerId: string
  ownerName: string
  framework: GoalFramework
  progress: number
  status: CycleGoalStatus
  track: TrackStatus | null
}

export interface GoalTree {
  cycle: {
    id: string
    name: string
    startsOn: string
    endsOn: string
    day: number
    days: number
  }
  stats: {
    total: number
    companyAndDepartment: number
    teamAndPersonal: number
    approved: number
    waiting: number
    onTrack: number
    atRisk: number
    behind: number
    averageProgress: number
  }
  rows: GoalTreeRow[]
  truncated: boolean
}

export interface KeyResult {
  id: string
  title: string
  measure: string | null
  unit: string | null
  startValue: number
  targetValue: number
  currentValue: number
  weight: number | null
  source: 'entered' | 'connected'
  sourceProvider: string | null
  sourceLabel: string | null
  sourceSyncedAt: string | null
  sourceConfig: Record<string, string> | null
  sourceNote: string | null
  sourceStale: boolean
  attainment: number
}

export interface ToolField {
  key: string
  label: string
  secret?: boolean
  optional?: boolean
  options?: string[]
  hint?: string
}

export interface ToolChoice {
  provider: string
  label: string
  configFields: ToolField[]
}

export interface ConnectedToolRow {
  provider: string
  label: string
  usedFor: string
  connectFields: ToolField[]
  status: 'connected' | 'failing' | 'not_connected'
  settings: Record<string, string>
  keyResults: number
  lastSyncedAt: string | null
  lastError: string | null
}

export interface ConnectedTools {
  refreshHours: number
  tools: ConnectedToolRow[]
}

export interface KeyResultConnection {
  provider: string
  config: Record<string, string>
}

export interface CycleGoal {
  id: string
  staffId: string
  ownerName: string
  cycleId: string
  framework: GoalFramework
  scope: GoalScope
  title: string
  description: string | null
  perspective: GoalPerspective | null
  initiative: string | null
  measures: KeyResult[]
  parentGoal: { id: string; title: string; ownerName: string } | null
  companyPriority: { id: string; title: string } | null
  dueOn: string
  reportFrequency: 'daily' | 'weekly' | 'monthly' | null
  visibility: GoalVisibility
  companyValues: string[]
  status: CycleGoalStatus
  progress: number
  rollUp: boolean
  rolledUpFrom: number
  version: number
  source: 'manual' | 'ai'
  submittedAt: string | null
  approvedAt: string | null
  approvedByName: string | null
  returnedAt: string | null
  returnNote: string | null
  returnedByName: string | null
  changeRequestedAt: string | null
  changeRequestNote: string | null
  completedAt: string | null
  createdAt: string
}

export interface CycleSummary {
  id: string
  name: string
  framework: GoalFramework
  startsOn: string
  endsOn: string
  day: number
  days: number
}

export interface MyGoals {
  cycle: CycleSummary | null
  approverName: string | null
  allowedScopes: GoalScope[]
  companyValues: string[]
  tools: ToolChoice[]
  goals: CycleGoal[]
}

export interface KeyResultDraft {
  id?: string | null
  title: string
  measure: string | null
  unit: string | null
  startValue: number
  targetValue: number
  weight: number | null
  connection: KeyResultConnection | null
}

export interface CycleGoalDraft {
  scope: GoalScope
  title: string
  description: string | null
  perspective: GoalPerspective | null
  initiative: string | null
  keyResults: KeyResultDraft[]
  parentGoalId: string | null
  companyPriorityId: string | null
  dueOn: string | null
  reportFrequency: 'daily' | 'weekly' | 'monthly' | null
  visibility: GoalVisibility
  companyValues: string[]
  rollUp: boolean
}

export interface LinkOptions {
  parents: { id: string; title: string; ownerName: string; scope: GoalScope }[]
  priorities: { id: string; title: string }[]
}

export interface GoalHistory {
  goal: CycleGoal
  updates: {
    id: string
    createdAt: string
    authorName: string | null
    keyResult: string | null
    from: string | null
    to: string | null
    note: string | null
  }[]
  changes: {
    id: string
    createdAt: string
    changedByName: string
    label: string
    oldValue: string | null
    newValue: string | null
    reason: string
  }[]
}

export interface GoalSuggestion {
  key: string
  title: string
  perspective: GoalPerspective | null
  keyResults: Omit<KeyResultDraft, 'id' | 'weight'>[]
  source: {
    kind: 'priority' | 'job_description'
    label: string
    companyPriorityId: string | null
  }
}

export interface TeamGoalItem {
  staff: { id: string; fullName: string; jobTitle: string }
  goal: CycleGoal
}

export interface TeamGoals {
  items: TeamGoalItem[]
  waiting: number
  people: number
}

export interface GoalChangeInput {
  version: number
  title: string
  dueOn: string
  keyResults: { id: string; targetValue: number }[]
  reason: string
}
