import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import React from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { GoalCycle } from '@/features/people/goalTypes'
import { FRAMEWORK_QUESTIONS } from '@/features/people/utils/goalFrameworks'

import { CycleSetup } from './CycleSetup'

const mocks = vi.hoisted(() => ({
  cycle: null as unknown,
  create: vi.fn(),
  update: vi.fn(),
  start: vi.fn(),
  recommend: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('@/features/people/hooks/useGoals', () => ({
  useGoalCycle: () => ({
    cycle: mocks.cycle,
    isLoading: false,
    hasError: false,
    mutate: vi.fn(),
  }),
}))
vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/organizations/hooks/useCompanyDetails', () => ({
  useDepartmentList: () => ({
    departments: [
      { id: 'd-sales', name: 'Sales' },
      { id: 'd-eng', name: 'Engineering' },
    ],
    isLoading: false,
  }),
}))
vi.mock('@/features/people/services/goalService', () => ({
  createGoalCycle: mocks.create,
  updateGoalCycle: mocks.update,
  startGoalCycle: mocks.start,
  recommendFramework: mocks.recommend,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const draft = (extra: Partial<GoalCycle> = {}): GoalCycle => ({
  id: 'c-1',
  name: 'Q1 2027',
  startsOn: '2027-01-01',
  endsOn: '2027-03-31',
  framework: 'okr',
  wholeCompany: true,
  status: 'draft',
  finished: false,
  departments: [],
  overrides: [],
  recommendation: null,
  version: 1,
  copiedFromId: null,
  createdByName: 'Halima Bello',
  startedAt: null,
  closedAt: null,
  ...extra,
})

const show = (path = '/new') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/new" element={<CycleSetup />} />
        <Route path="/:cycleId/edit" element={<CycleSetup />} />
        <Route path="*" element={<p>Somewhere else</p>} />
      </Routes>
    </MemoryRouter>,
  )

const fill = () => {
  fireEvent.change(screen.getByLabelText('Cycle name'), {
    target: { value: 'Q1 2027' },
  })
  fireEvent.change(screen.getByLabelText('Starts'), {
    target: { value: '2027-01-01' },
  })
  fireEvent.change(screen.getByLabelText('Ends'), {
    target: { value: '2027-03-31' },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.cycle = null
})

describe('CycleSetup', () => {
  it('asks for the details before moving on', () => {
    show()
    fireEvent.click(screen.getByText('Continue to framework'))
    expect(screen.getByText('Give the cycle a name.')).toBeTruthy()
  })

  it('explains each template in five parts and needs one chosen', () => {
    show()
    fill()
    fireEvent.click(screen.getByText('Continue to framework'))
    for (const name of [
      'Key performance indicators',
      'Objectives and key results',
      'Balanced Scorecard',
    ]) {
      expect(screen.getByRole('article', { name })).toBeTruthy()
    }
    expect(screen.getAllByText('When not to use it')).toHaveLength(3)
    fireEvent.click(screen.getByText('Continue to review'))
    expect(
      screen.getByText('Choose the template everyone in this cycle will use.'),
    ).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Choose OKR' }))
    expect(screen.getByText('Selected: OKR')).toBeTruthy()
  })

  it('shows the overlap error the server gives and keeps the form', async () => {
    mocks.create.mockRejectedValue({
      response: {
        data: {
          message:
            'This cycle was not saved. It overlaps Q4 2026, which uses KPI for the Sales department.',
        },
      },
    })
    show()
    fill()
    fireEvent.click(screen.getByText('Continue to framework'))
    fireEvent.click(screen.getByRole('button', { name: 'Choose OKR' }))
    fireEvent.click(screen.getByText('Save draft'))
    await waitFor(() =>
      expect(
        screen.getByText(/It overlaps Q4 2026, which uses KPI/),
      ).toBeTruthy(),
    )
    expect(screen.getByText('Selected: OKR')).toBeTruthy()
  })

  it('recommends a template from the ten answers and lets HR use it', async () => {
    mocks.recommend.mockResolvedValue({
      framework: 'okr',
      runnerUp: 'bsc',
      reason: 'OKR suits fast-moving teams.',
      answersUsed: ['organisationType'],
      answers: Object.fromEntries(
        FRAMEWORK_QUESTIONS.map((question) => [
          question.key,
          question.options[2]?.value ?? question.options[0]!.value,
        ]),
      ),
    })
    show()
    fill()
    fireEvent.click(screen.getByText('Continue to framework'))
    fireEvent.click(screen.getByText('Help me choose'))
    const submit = screen.getByRole('button', {
      name: 'Show my recommendation',
    }) as HTMLButtonElement
    expect(submit.disabled).toBe(true)
    for (const question of FRAMEWORK_QUESTIONS) {
      const group = screen.getByRole('group', { name: question.text })
      fireEvent.click(
        within(group).getByRole('button', { name: question.options[0]!.label }),
      )
    }
    expect(screen.getByText('10 of 10 answered')).toBeTruthy()
    fireEvent.click(submit)
    await waitFor(() =>
      expect(screen.getByText('We recommend OKR')).toBeTruthy(),
    )
    expect(screen.getByText('Organisation type')).toBeTruthy()
    fireEvent.click(screen.getByText('Use OKR for this cycle'))
    expect(screen.getByText('Selected: OKR')).toBeTruthy()
  })

  it('saves a loaded draft and starts it', async () => {
    mocks.cycle = draft()
    mocks.update.mockResolvedValue(draft({ version: 2 }))
    mocks.start.mockResolvedValue(draft({ status: 'active', version: 3 }))
    show('/c-1/edit')
    fireEvent.click(screen.getByText('Continue to framework'))
    fireEvent.click(screen.getByText('Continue to review'))
    fireEvent.click(screen.getByText('Start cycle'))
    await waitFor(() =>
      expect(mocks.start).toHaveBeenCalledWith('o-1', 'c-1', 2),
    )
    expect(mocks.update).toHaveBeenCalledWith(
      'o-1',
      'c-1',
      expect.objectContaining({ framework: 'okr', version: 1 }),
    )
  })

  it('refuses to edit a cycle that has started', () => {
    mocks.cycle = draft({ status: 'active' })
    show('/c-1/edit')
    expect(screen.getByText('This cycle has already started')).toBeTruthy()
  })
})
