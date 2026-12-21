import { httpClient } from '@/features/auth/services/httpClient'

import {
  ConnectedTools,
  CycleGoal,
  CycleGoalDraft,
  CycleInput,
  CycleSummary,
  FrameworkRecommendation,
  GoalChangeInput,
  GoalCycle,
  GoalHistory,
  GoalSuggestion,
  GoalTree,
  LinkOptions,
  MyGoals,
  RecommendationAnswers,
  TeamGoals,
} from '../goalTypes'
import { Envelope } from '../types'
import { MY_WORK_KEY } from './peopleService'

const AI_TIMEOUT = { timeout: 90_000 }

const unwrap = <T>(promise: Promise<{ data: Envelope<T> }>) =>
  promise.then((response) => response.data.data)

const cycleOf = (promise: Promise<{ data: Envelope<{ cycle: GoalCycle }> }>) =>
  unwrap(promise).then((data) => data.cycle)

const goalOf = (promise: Promise<{ data: Envelope<{ goal: CycleGoal }> }>) =>
  unwrap(promise).then((data) => data.goal)

export const goalCyclesKey = (organizationId: string) =>
  `/organizations/${organizationId}/goal-cycles`

export const connectedToolsKey = (organizationId: string) =>
  `/organizations/${organizationId}/connected-tools`

export const fetchConnectedTools = (key: string) =>
  unwrap<ConnectedTools>(httpClient.get(key))

export const connectTool = (
  organizationId: string,
  provider: string,
  values: Record<string, string>,
) =>
  unwrap<ConnectedTools>(
    httpClient.put(`${connectedToolsKey(organizationId)}/${provider}`, {
      values,
    }),
  )

export const disconnectTool = (organizationId: string, provider: string) =>
  unwrap<ConnectedTools>(
    httpClient.delete(`${connectedToolsKey(organizationId)}/${provider}`),
  )

export const goalCycleKey = (organizationId: string, cycleId: string) =>
  `${goalCyclesKey(organizationId)}/${cycleId}`

export const goalTreeKey = (
  organizationId: string,
  cycleId: string,
  filter: { departmentId: string | null; status: string },
) => {
  const query = new URLSearchParams({ status: filter.status })
  if (filter.departmentId) query.set('departmentId', filter.departmentId)
  return `${goalCycleKey(organizationId, cycleId)}/tree?${query.toString()}`
}

export const fetchGoalCycles = (organizationId: string) =>
  unwrap<{ cycles: GoalCycle[] }>(
    httpClient.get(goalCyclesKey(organizationId)),
  ).then((data) => data.cycles)

export const fetchGoalCycle = (organizationId: string, cycleId: string) =>
  cycleOf(httpClient.get(goalCycleKey(organizationId, cycleId)))

export const createGoalCycle = (organizationId: string, input: CycleInput) =>
  cycleOf(httpClient.post(goalCyclesKey(organizationId), input))

export const updateGoalCycle = (
  organizationId: string,
  cycleId: string,
  input: CycleInput & { version: number },
) => cycleOf(httpClient.put(goalCycleKey(organizationId, cycleId), input))

export const startGoalCycle = (
  organizationId: string,
  cycleId: string,
  version: number,
) =>
  cycleOf(
    httpClient.post(`${goalCycleKey(organizationId, cycleId)}/start`, {
      version,
    }),
  )

export const copyGoalCycle = (
  organizationId: string,
  cycleId: string,
  input: { name: string; startsOn: string; endsOn: string },
) =>
  cycleOf(
    httpClient.post(`${goalCycleKey(organizationId, cycleId)}/copy`, input),
  )

export const deleteGoalCycle = (organizationId: string, cycleId: string) =>
  httpClient.delete(goalCycleKey(organizationId, cycleId))

export const recommendFramework = (
  organizationId: string,
  answers: RecommendationAnswers,
) =>
  unwrap<{ recommendation: FrameworkRecommendation }>(
    httpClient.post(`${goalCyclesKey(organizationId)}/recommendation`, {
      answers,
    }),
  ).then((data) => data.recommendation)

export const fetchGoalTree = (key: string) =>
  unwrap<GoalTree>(httpClient.get(key))

export const myGoalsKey = (staffId: string) =>
  `${MY_WORK_KEY}/${staffId}/cycle-goals`

export const fetchMyGoals = (staffId: string) =>
  unwrap<MyGoals>(httpClient.get(myGoalsKey(staffId)))

export const fetchLinkOptions = (staffId: string) =>
  unwrap<LinkOptions>(httpClient.get(`${myGoalsKey(staffId)}/link-options`))

export const proposeGoal = (
  staffId: string,
  draft: CycleGoalDraft,
  options: { submit: boolean; suggested?: boolean },
) =>
  goalOf(
    httpClient.post(myGoalsKey(staffId), {
      ...draft,
      submit: options.submit,
      suggested: options.suggested ?? false,
    }),
  )

export const editMyGoal = (
  staffId: string,
  goalId: string,
  draft: CycleGoalDraft,
  version: number,
  submit: boolean,
) =>
  goalOf(
    httpClient.put(`${myGoalsKey(staffId)}/${goalId}`, {
      ...draft,
      version,
      submit,
    }),
  )

export const submitMyGoal = (staffId: string, goal: CycleGoal) =>
  goalOf(
    httpClient.post(`${myGoalsKey(staffId)}/${goal.id}/submit`, {
      version: goal.version,
    }),
  )

export const withdrawMyGoal = (staffId: string, goalId: string) =>
  goalOf(httpClient.post(`${myGoalsKey(staffId)}/${goalId}/withdraw`))

export const deleteMyGoal = (staffId: string, goalId: string) =>
  httpClient.delete(`${myGoalsKey(staffId)}/${goalId}`)

export const updateKeyResult = (
  staffId: string,
  goalId: string,
  keyResultId: string,
  value: number,
  note: string | null,
) =>
  goalOf(
    httpClient.put(
      `${myGoalsKey(staffId)}/${goalId}/key-results/${keyResultId}`,
      { value, note },
    ),
  )

export const saveSourceNote = (
  staffId: string,
  goalId: string,
  keyResultId: string,
  note: string | null,
) =>
  goalOf(
    httpClient.put(
      `${myGoalsKey(staffId)}/${goalId}/key-results/${keyResultId}/note`,
      { note },
    ),
  )

export const requestGoalChange = (
  staffId: string,
  goalId: string,
  note: string,
) =>
  goalOf(
    httpClient.post(`${myGoalsKey(staffId)}/${goalId}/change-request`, {
      note,
    }),
  )

export const myGoalHistoryKey = (staffId: string, goalId: string) =>
  `${myGoalsKey(staffId)}/${goalId}/history`

export const scopedGoalHistoryKey = (base: string, goalId: string) =>
  `${base}/goals/${goalId}/history`

export const fetchGoalHistory = (key: string) =>
  unwrap<{ history: GoalHistory }>(httpClient.get(key)).then(
    (data) => data.history,
  )

export const fetchGoalSuggestions = (staffId: string) =>
  unwrap<{ suggestions: GoalSuggestion[] }>(
    httpClient.post(
      `${myGoalsKey(staffId)}/suggestions`,
      undefined,
      AI_TIMEOUT,
    ),
  ).then((data) => data.suggestions)

export const teamGoalsKey = (managerStaffId: string, status: string) =>
  `${MY_WORK_KEY}/${managerStaffId}/team-goals?status=${status}`

export const fetchTeamGoals = (key: string) =>
  unwrap<TeamGoals>(httpClient.get(key))

/** `base` is `teamPerformanceBase` or `hrPerformanceBase`. */
export const returnGoal = (base: string, goal: CycleGoal, note: string) =>
  goalOf(
    httpClient.post(`${base}/goals/${goal.id}/return`, {
      version: goal.version,
      note,
    }),
  )

export const changeGoal = (
  base: string,
  goalId: string,
  input: GoalChangeInput,
) => goalOf(httpClient.post(`${base}/goals/${goalId}/change`, input))

/** A manager's or HR's read of one person's cycle goals. `base` is a performance base. */
export const scopedCycleGoalsKey = (base: string) => `${base}/cycle-goals`

export const fetchScopedCycleGoals = (key: string) =>
  unwrap<{ cycle: CycleSummary | null; goals: CycleGoal[] }>(
    httpClient.get(key),
  )
