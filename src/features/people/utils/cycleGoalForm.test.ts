import { describe, expect, it } from 'vitest'

import {
  draftFromForm,
  emptyGoalForm,
  emptyRow,
  goalFormProblem,
  measureNow,
} from './cycleGoalForm'

const okr = () => {
  const form = emptyGoalForm('okr', 'self')
  form.title = 'Make design hand-off painless'
  form.results = form.results.map((row, index) => ({
    ...row,
    title: `Key result ${index + 1}`,
    start: index === 0 ? '5' : '70',
    target: index === 0 ? '2' : '95',
  }))
  return form
}

describe('goalFormProblem', () => {
  it('accepts a complete objective', () => {
    expect(goalFormProblem('okr', okr())).toBeNull()
  })

  it('needs two to five key results for an objective', () => {
    const form = okr()
    form.results = form.results.slice(0, 1)
    expect(goalFormProblem('okr', form)).toBe(
      'An objective needs 2 to 5 key results.',
    )
  })

  it('refuses a target equal to the start value', () => {
    const form = okr()
    form.results[0]!.target = '5'
    expect(goalFormProblem('okr', form)).toBe(
      'The target must be different from the start value.',
    )
  })

  it('needs every weight or none, adding up to 100', () => {
    const form = okr()
    form.results[0]!.weight = '40'
    expect(goalFormProblem('okr', form)).toBe(
      'Give every key result a weight, or leave all of them empty.',
    )
    form.results[1]!.weight = '50'
    expect(goalFormProblem('okr', form)).toBe(
      'The weights add up to 90%. They must add up to 100%.',
    )
    form.results[1]!.weight = '60'
    expect(goalFormProblem('okr', form)).toBeNull()
  })

  it('needs a measure for a KPI and a perspective for a scorecard goal', () => {
    const kpi = emptyGoalForm('kpi', 'self')
    kpi.title = 'Book 40 demos every month'
    expect(goalFormProblem('kpi', kpi)).toBe('Say what is measured.')
    const bsc = emptyGoalForm('bsc', 'self')
    bsc.title = 'Raise customer satisfaction'
    bsc.perspective = null
    expect(goalFormProblem('bsc', bsc)).toBe(
      'Choose the perspective this goal belongs to.',
    )
  })
})

describe('draftFromForm', () => {
  it('uses the measure as the title of a single measure', () => {
    const form = emptyGoalForm('kpi', 'team')
    form.title = 'Book 40 demos every month'
    form.results = [
      {
        ...emptyRow(),
        measure: 'Demos booked',
        unit: 'count',
        start: '0',
        target: '40',
      },
    ]
    form.isPrivate = true
    const draft = draftFromForm('kpi', form)
    expect(draft.keyResults).toEqual([
      {
        id: null,
        title: 'Demos booked',
        measure: 'Demos booked',
        unit: 'count',
        startValue: 0,
        targetValue: 40,
        weight: null,
        connection: null,
      },
    ])
    expect(draft).toMatchObject({
      scope: 'team',
      visibility: 'private',
      perspective: null,
      dueOn: null,
    })
  })
})

describe('measureNow', () => {
  it('reads a growing count as progress towards the target', () => {
    expect(
      measureNow({
        currentValue: 82,
        startValue: 70,
        targetValue: 95,
        unit: null,
      }),
    ).toBe('82 of 95')
  })

  it('reads a falling number or a percentage as its value now', () => {
    expect(
      measureNow({
        currentValue: 3,
        startValue: 5,
        targetValue: 2,
        unit: 'days',
      }),
    ).toBe('3 days now')
    expect(
      measureNow({
        currentValue: 94,
        startValue: 80,
        targetValue: 99,
        unit: 'percent',
      }),
    ).toBe('94 percent now')
  })
})
