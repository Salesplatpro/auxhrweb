import { describe, expect, it } from 'vitest'

import { LevelRow } from '../structureTypes'
import {
  blankLevel,
  fromDefaults,
  ladderProblem,
  moveLevel,
  sameLadder,
  toEditable,
  toProposed,
} from './ladder'

const row = (
  id: string,
  name: string,
  extra: Partial<LevelRow> = {},
): LevelRow => ({
  id,
  name,
  rank: 1,
  canHaveReports: true,
  goalScope: 'team',
  fullBranchVisibility: true,
  aiAdvice: true,
  roleCount: 0,
  peopleCount: 0,
  ...extra,
})

describe('ladder rules', () => {
  it('turns AI advice off for whichever level is at rank 1', () => {
    const levels = moveLevel(
      toEditable([row('a', 'Head'), row('b', 'Lead')]),
      1,
      0,
    )
    expect(
      toProposed(levels).map((level) => [level.name, level.aiAdvice]),
    ).toEqual([
      ['Lead', false],
      ['Head', true],
    ])
  })

  it('names the first problem with the ladder', () => {
    expect(ladderProblem([])).toBe('Add at least one level.')
    expect(ladderProblem([blankLevel()])).toBe('Give every level a name.')
    const twins = toEditable([row('a', 'Head'), row('b', 'head')])
    expect(ladderProblem(twins)).toBe('Two levels are called head.')
    expect(ladderProblem(toEditable([row('a', 'Head')]))).toBeNull()
  })

  it('knows when nothing has changed', () => {
    const saved = [
      row('a', 'Executive', { aiAdvice: false }),
      row('b', 'Staff'),
    ]
    const levels = toEditable(saved)
    expect(sameLadder(levels, saved)).toBe(true)
    expect(sameLadder(moveLevel(levels, 0, 1), saved)).toBe(false)
  })

  it('keeps the ids of current levels when resetting to the defaults', () => {
    const current = toEditable([row('a', 'Head', { roleCount: 2 })])
    const reset = fromDefaults(
      [
        {
          name: 'Executive',
          canHaveReports: true,
          goalScope: 'company',
          fullBranchVisibility: true,
          aiAdvice: false,
        },
        {
          name: 'Head',
          canHaveReports: true,
          goalScope: 'department',
          fullBranchVisibility: true,
          aiAdvice: true,
        },
      ],
      current,
    )
    expect(
      reset.map((level) => [level.name, level.id, level.roleCount]),
    ).toEqual([
      ['Executive', null, 0],
      ['Head', 'a', 2],
    ])
  })
})
