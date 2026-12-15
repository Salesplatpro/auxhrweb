import {
  GoalScope,
  LevelChangeKind,
  LevelRow,
  LevelSettings,
  ProposedLevel,
} from '../structureTypes'

export const MAX_LEVELS = 20
export const MAX_LEVEL_NAME = 60

export interface EditableLevel extends ProposedLevel {
  /** Stable key for React and drag, since new levels have no id yet. */
  key: string
  roleCount: number
}

export const GOAL_SCOPE_OPTIONS: Array<{ value: GoalScope; label: string }> = [
  { value: 'company', label: 'Company' },
  { value: 'department', label: 'Department' },
  { value: 'team', label: 'Team' },
  { value: 'self', label: 'Self' },
]

export const CHANGE_KIND_LABELS: Record<LevelChangeKind, string> = {
  added: 'Add a level',
  renamed: 'Rename a level',
  changed: 'Change a level',
  reordered: 'Reorder',
  removed: 'Remove a level',
}

let nextKey = 0
const newKey = () => `new-${(nextKey += 1)}`

export const toEditable = (levels: LevelRow[]): EditableLevel[] =>
  levels.map((level) => ({
    key: level.id,
    id: level.id,
    name: level.name,
    canHaveReports: level.canHaveReports,
    goalScope: level.goalScope,
    fullBranchVisibility: level.fullBranchVisibility,
    aiAdvice: level.aiAdvice,
    roleCount: level.roleCount,
  }))

/** The default five, keeping the ids of current levels with the same name so their roles stay put. */
export const fromDefaults = (
  defaults: LevelSettings[],
  current: EditableLevel[],
): EditableLevel[] =>
  defaults.map((level) => {
    const match = current.find(
      (item) => item.id && item.name.toLowerCase() === level.name.toLowerCase(),
    )
    return {
      ...level,
      key: match?.key ?? newKey(),
      id: match?.id ?? null,
      roleCount: match?.roleCount ?? 0,
    }
  })

export const blankLevel = (): EditableLevel => ({
  key: newKey(),
  id: null,
  name: '',
  canHaveReports: false,
  goalScope: 'self',
  fullBranchVisibility: false,
  aiAdvice: true,
  roleCount: 0,
})

export const moveLevel = (
  levels: EditableLevel[],
  from: number,
  to: number,
): EditableLevel[] => {
  if (from === to || to < 0 || to >= levels.length) return levels
  const next = [...levels]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved!)
  return next
}

/** Rank 1 never gets weekly AI advice, wherever a level lands. */
export const toProposed = (levels: EditableLevel[]): ProposedLevel[] =>
  levels.map((level, index) => ({
    id: level.id,
    name: level.name.trim(),
    canHaveReports: level.canHaveReports,
    goalScope: level.goalScope,
    fullBranchVisibility: level.fullBranchVisibility,
    aiAdvice: index === 0 ? false : level.aiAdvice,
  }))

export const ladderProblem = (levels: EditableLevel[]): string | null => {
  if (levels.length === 0) return 'Add at least one level.'
  if (levels.length > MAX_LEVELS) return `Use at most ${MAX_LEVELS} levels.`
  const names = new Set<string>()
  for (const level of levels) {
    const name = level.name.trim().toLowerCase()
    if (!name) return 'Give every level a name.'
    if (name.length > MAX_LEVEL_NAME) {
      return `Keep level names under ${MAX_LEVEL_NAME} characters.`
    }
    if (names.has(name)) return `Two levels are called ${level.name.trim()}.`
    names.add(name)
  }
  return null
}

export const sameLadder = (
  levels: EditableLevel[],
  saved: LevelRow[],
): boolean => {
  const proposed = toProposed(levels)
  return (
    proposed.length === saved.length &&
    proposed.every((level, index) => {
      const other = saved[index]!
      return (
        level.id === other.id &&
        level.name === other.name &&
        level.canHaveReports === other.canHaveReports &&
        level.goalScope === other.goalScope &&
        level.fullBranchVisibility === other.fullBranchVisibility &&
        level.aiAdvice === other.aiAdvice
      )
    })
  )
}

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`
