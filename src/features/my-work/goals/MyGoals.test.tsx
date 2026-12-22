import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  CycleGoal,
  KeyResult,
  MyGoals as Data,
} from '@/features/people/goalTypes'

import { MyGoals } from './MyGoals'

const mocks = vi.hoisted(() => ({
  data: null as unknown,
  mutate: vi.fn(),
  submit: vi.fn(),
  withdraw: vi.fn(),
  update: vi.fn(),
  propose: vi.fn(),
  edit: vi.fn(),
  note: vi.fn(),
  suggestions: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('@/features/people/hooks/useGoals', () => ({
  useMyGoals: () => ({
    data: mocks.data,
    isLoading: false,
    hasError: false,
    mutate: mocks.mutate,
  }),
  useLinkOptions: () => ({ parents: [], priorities: [], isLoading: false }),
  useGoalHistory: () => ({ history: null, isLoading: false, hasError: false }),
}))
vi.mock('@/features/people/hooks/usePerformance', () => ({
  useMyPerformance: () => ({ performance: { completionRequests: [] } }),
  usePerformanceChange: () => ({ updateCache: vi.fn() }),
  useGoalReports: () => ({ reports: null, isLoading: false, hasError: false }),
}))
vi.mock('@/features/people/services/goalService', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  submitMyGoal: mocks.submit,
  withdrawMyGoal: mocks.withdraw,
  updateKeyResult: mocks.update,
  proposeGoal: mocks.propose,
  editMyGoal: mocks.edit,
  saveSourceNote: mocks.note,
  fetchGoalSuggestions: mocks.suggestions,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const measure = (extra: Partial<KeyResult> = {}): KeyResult => ({
  id: 'kr-1',
  title: 'Cut hand-off time from 5 days to 2',
  measure: 'Hand-off time',
  unit: 'days',
  startValue: 5,
  targetValue: 2,
  currentValue: 3,
  weight: null,
  source: 'entered',
  sourceProvider: null,
  sourceLabel: null,
  sourceSyncedAt: null,
  sourceConfig: null,
  sourceNote: null,
  sourceStale: false,
  attainment: 67,
  ...extra,
})

const goal = (extra: Partial<CycleGoal>): CycleGoal => ({
  id: 'g-1',
  staffId: 's-1',
  ownerName: 'Amaka Obi',
  cycleId: 'c-1',
  framework: 'okr',
  scope: 'self',
  title: 'Publish the hand-off checklist',
  description: null,
  perspective: null,
  initiative: null,
  measures: [
    measure(),
    measure({
      id: 'kr-2',
      title: 'Reach 95 percent',
      unit: null,
      startValue: 70,
      targetValue: 95,
      currentValue: 82,
    }),
  ],
  parentGoal: null,
  companyPriority: null,
  dueOn: '2027-03-31',
  reportFrequency: null,
  visibility: 'public',
  companyValues: [],
  status: 'approved',
  progress: 55,
  rollUp: false,
  rolledUpFrom: 0,
  version: 2,
  source: 'manual',
  submittedAt: '2026-11-20T10:00:00Z',
  approvedAt: '2026-11-21T10:00:00Z',
  approvedByName: 'Tunde Bakare',
  returnedAt: null,
  returnNote: null,
  returnedByName: null,
  changeRequestedAt: null,
  changeRequestNote: null,
  completedAt: null,
  createdAt: '2026-11-19T10:00:00Z',
  ...extra,
})

const data = (goals: CycleGoal[]): Data => ({
  cycle: {
    id: 'c-1',
    name: 'Q1 2027',
    framework: 'okr',
    startsOn: '2027-01-01',
    endsOn: '2027-03-31',
    day: 54,
    days: 90,
  },
  approverName: 'Tunde Bakare',
  allowedScopes: ['self'],
  companyValues: ['Craft', 'Ownership'],
  tools: [],
  goals,
})

beforeEach(() => {
  vi.clearAllMocks()
  mocks.data = data([
    goal({}),
    goal({
      id: 'g-2',
      title: 'Run 4 design critique sessions',
      status: 'draft',
      submittedAt: null,
      approvedAt: null,
      approvedByName: null,
    }),
    goal({
      id: 'g-3',
      title: 'Document the design token rules',
      status: 'returned',
      returnNote: 'Make the target measurable.',
      returnedByName: 'Tunde Bakare',
    }),
  ])
})

describe('MyGoals', () => {
  it('shows the cycle, counts each status and how each goal stands', () => {
    render(<MyGoals staffId="s-1" />)
    expect(screen.getByText('Q1 2027 goal cycle')).toBeTruthy()
    expect(screen.getByText('1 Jan 2027 to 31 Mar 2027, day 54')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'All 3' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Not sent 1' })).toBeTruthy()
    expect(screen.getByText('55% overall')).toBeTruthy()
    expect(screen.getAllByText('3 days now')[0]).toBeTruthy()
    expect(screen.getAllByText('82 of 95')[0]).toBeTruthy()
    expect(
      screen.getByText(
        'Tunde Bakare asked for changes: Make the target measurable.',
      ),
    ).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Changes 1' }))
    expect(screen.queryByText('Publish the hand-off checklist')).toBeNull()
  })

  it('shows where a roll-up goal gets its progress and offers no number to type', () => {
    mocks.data = data([goal({ rollUp: true, rolledUpFrom: 2 })])
    render(<MyGoals staffId="s-1" />)
    expect(screen.getByText('Rolled up from 2 goals')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Update' })).toBeNull()
  })

  it('records a new value with a note', async () => {
    mocks.update.mockResolvedValue(goal({ progress: 70 }))
    render(<MyGoals staffId="s-1" />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Update' })[0]!)
    fireEvent.change(screen.getByLabelText('Hand-off time now'), {
      target: { value: '2.5' },
    })
    fireEvent.change(screen.getByLabelText('Comment (optional)'), {
      target: { value: 'Checklist drafted' },
    })
    fireEvent.click(screen.getByText('Save progress'))
    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith(
        's-1',
        'g-1',
        'kr-1',
        2.5,
        'Checklist drafted',
      ),
    )
  })

  it('sends a draft for approval', async () => {
    mocks.submit.mockResolvedValue(goal({ id: 'g-2', status: 'submitted' }))
    render(<MyGoals staffId="s-1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Submit for approval' }))
    await waitFor(() => expect(mocks.submit).toHaveBeenCalled())
    expect(mocks.notify).toHaveBeenCalledWith(
      'success',
      'Sent to Tunde Bakare for approval.',
    )
  })

  it('opens the form with the returned goal to fix and resend', () => {
    render(<MyGoals staffId="s-1" />)
    fireEvent.click(screen.getByText('Edit and resubmit'))
    expect(screen.getByText('Edit goal')).toBeTruthy()
    expect((screen.getByLabelText('Objective') as HTMLInputElement).value).toBe(
      'Document the design token rules',
    )
    expect(screen.getByText('Craft')).toBeTruthy()
  })

  it('shows sourced suggestions and saves an accepted one as a draft', async () => {
    mocks.suggestions.mockResolvedValue([
      {
        key: 's1',
        title: 'Raise first-review approval',
        perspective: null,
        keyResults: [
          {
            title: 'Approval rate',
            measure: 'Rate',
            unit: '%',
            startValue: 70,
            targetValue: 90,
          },
          {
            title: 'Reviews held',
            measure: 'Reviews',
            unit: null,
            startValue: 0,
            targetValue: 6,
          },
        ],
        source: {
          kind: 'priority',
          label: 'Annual report 2025, page 6, Better first reviews',
          companyPriorityId: 'p-1',
        },
      },
    ])
    mocks.propose.mockResolvedValue(goal({ id: 'g-9', status: 'draft' }))
    render(<MyGoals staffId="s-1" />)
    fireEvent.click(screen.getByText('See suggested goals'))
    await waitFor(() =>
      expect(
        screen.getByText(
          'Source: Annual report 2025, page 6, Better first reviews',
        ),
      ).toBeTruthy(),
    )
    fireEvent.click(screen.getByText('Accept as draft'))
    await waitFor(() => expect(mocks.propose).toHaveBeenCalled())
    const [, draft, options] = mocks.propose.mock.calls[0]!
    expect(options).toEqual({ submit: false, suggested: true })
    expect(draft).toMatchObject({
      title: 'Raise first-review approval',
      companyPriorityId: 'p-1',
    })
  })

  it('shows a number from a connected tool, offers no typing and takes a note', async () => {
    mocks.data = data([
      goal({
        measures: [
          measure({
            source: 'connected',
            sourceProvider: 'datadog',
            sourceLabel: 'Datadog',
            sourceSyncedAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
            sourceStale: true,
          }),
        ],
      }),
    ])
    mocks.note.mockResolvedValue(goal({}))
    render(<MyGoals staffId="s-1" />)
    expect(
      screen.getByText(
        'From Datadog, 2 hours ago. Datadog did not answer on the last refresh, so this is its last number.',
      ),
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Update' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Add a note' }))
    fireEvent.change(screen.getByLabelText('Note'), {
      target: { value: 'Includes the old checkout service' },
    })
    fireEvent.click(screen.getByText('Save note'))
    await waitFor(() =>
      expect(mocks.note).toHaveBeenCalledWith(
        's-1',
        'g-1',
        'kr-1',
        'Includes the old checkout service',
      ),
    )
  })

  it('links a key result to a connected tool in the goal form', async () => {
    mocks.data = {
      ...data([
        goal({
          id: 'g-3',
          title: 'Document the design token rules',
          status: 'returned',
        }),
      ]),
      tools: [
        {
          provider: 'datadog',
          label: 'Datadog',
          configFields: [{ key: 'query', label: 'Metric query' }],
        },
      ],
    }
    mocks.edit.mockResolvedValue(goal({ id: 'g-3', status: 'submitted' }))
    render(<MyGoals staffId="s-1" />)
    fireEvent.click(screen.getByText('Edit and resubmit'))
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Entered by you' })[0]!,
    )
    fireEvent.click(screen.getByText('Datadog'))
    fireEvent.change(screen.getByLabelText('Metric query'), {
      target: { value: 'avg:api.latency{*}' },
    })
    fireEvent.click(screen.getAllByText('Submit for approval').at(-1)!)
    await waitFor(() => expect(mocks.edit).toHaveBeenCalled())
    const draft = mocks.edit.mock.calls[0]![2] as {
      keyResults: Array<{ connection: unknown }>
    }
    expect(draft.keyResults[0]!.connection).toEqual({
      provider: 'datadog',
      config: { query: 'avg:api.latency{*}' },
    })
  })

  it('invites the first goal when there are none', () => {
    mocks.data = data([])
    render(<MyGoals staffId="s-1" />)
    expect(screen.getByText('You have no goals yet')).toBeTruthy()
  })
})
