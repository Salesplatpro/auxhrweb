import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ManagedPerformance } from '../../types'
import { PerformanceCards } from './PerformanceCards'

const mocks = vi.hoisted(() => ({
  fetchPerformance: vi.fn(),
  approveGoal: vi.fn(),
  approveGoals: vi.fn(),
  addGoal: vi.fn(),
  addDevelopmentItem: vi.fn(),
  suggestGoals: vi.fn(),
  requestEfficiencyTip: vi.fn(),
  saveReportNote: vi.fn(),
  editDevelopmentItem: vi.fn(),
  agreeDevelopmentItem: vi.fn(),
  fetchDevelopmentChanges: vi.fn(),
  fetchManagerReport: vi.fn(),
  saveManagerReport: vi.fn(),
  writeJobDescription: vi.fn(),
  saveJobDescription: vi.fn(),
  approveCompletion: vi.fn(),
  returnCompletion: vi.fn(),
  downloadEvidence: vi.fn(),
  completeGoal: vi.fn(),
  reopenGoal: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('../../services/peopleService', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...mocks,
}))

vi.mock('../../services/efficiencyReportService', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchManagerReport: mocks.fetchManagerReport,
  saveManagerReport: mocks.saveManagerReport,
}))

vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const performance: ManagedPerformance = {
  completionRequests: [],
  staffId: 's-1',
  isExecutive: false,
  jobDescription: null,
  goals: [
    {
      id: 'g-1',
      title: 'Ship the redesign',
      keyResults: ['Launch by March'],
      target: '1 launch',
      dueOn: '2099-01-01',
      progress: 0,
      status: 'draft',
      source: 'ai',
      version: 3,
      approvedByName: null,
      approvedAt: null,
      completedAt: null,
      completedByName: null,
      reportFrequency: null,
    },
  ],
  reports: {
    total: 1,
    items: [
      {
        id: 'r-1',
        weekStart: '2026-11-02',
        did: 'Shipped <b>page</b>',
        blocked: '',
        nextWeek: '',
        textVersion: 2,
        submittedAt: '',
        managerNote: null,
        managerNoteByName: null,
        managerNoteAt: null,
        noteVersion: 0,
        advice: null,
        adviceItems: null,
        adviceAt: null,
      },
    ],
  },
  development: [
    {
      id: 'd-1',
      weakArea: 'SQL',
      action: 'Take the course',
      dueOn: null,
      yearGoal: null,
      status: 'proposed',
      state: 'not_started',
      source: 'ai',
      progress: 0,
      agreedByName: null,
      agreedAt: null,
      waitingForManager: false,
      version: 1,
    },
    {
      id: 'd-2',
      weakArea: 'Negotiation',
      action: 'Take the course',
      dueOn: null,
      yearGoal: 'Close a deal alone',
      status: 'open',
      state: 'in_progress',
      source: 'manual',
      progress: 40,
      agreedByName: null,
      agreedAt: null,
      waitingForManager: true,
      version: 2,
    },
  ],
  feedback: [],
  efficiency: {
    quarter: '2026-Q4',
    score: 70,
    partial: true,
    parts: [
      { key: 'goals', weight: 0.5, value: 70 },
      { key: 'reports', weight: 0.25, value: null },
      { key: 'rating', weight: 0.25, value: null },
    ],
  },
  efficiencyTip: null,
}

const renderCards = (
  overrides: Partial<ManagedPerformance> = {},
  props: { readOnly?: boolean; hr?: boolean; canReview?: boolean } = {},
) => {
  mocks.fetchPerformance.mockResolvedValue({ ...performance, ...overrides })
  return render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter>
        <PerformanceCards
          base="/base"
          readOnly={props.readOnly ?? false}
          hr={props.hr ? { organizationId: 'o', staffId: 's-1' } : undefined}
          canReview={props.canReview}
        />
      </MemoryRouter>
    </SWRConfig>,
  )
}

describe('PerformanceCards', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.fetchDevelopmentChanges.mockResolvedValue([])
    mocks.fetchManagerReport.mockResolvedValue({
      report: null,
      snapshot: {
        quarter: '2027-Q1',
        score: 70,
        partial: false,
        parts: [
          { key: 'goals', weight: 0.5, value: 60 },
          { key: 'reports', weight: 0.25, value: 80 },
          { key: 'rating', weight: 0.25, value: 80 },
        ],
        goals: 2,
        reports: 8,
        feedback: [],
      },
      suggestions: ['Block time for deep work'],
    })
  })

  it('explains a load failure, such as a person leaving the team', async () => {
    mocks.fetchPerformance.mockRejectedValue(new Error('404'))
    render(
      <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
        <PerformanceCards base="/base" readOnly={false} />
      </SWRConfig>,
    )
    expect(await screen.findByText("Couldn't load performance")).toBeTruthy()
  })

  it('shows a partial score and says which parts are missing', async () => {
    renderCards()
    expect(await screen.findByText('70 / 100')).toBeTruthy()
    expect(screen.getByText(/Partial score/)).toBeTruthy()
    expect(screen.getAllByText('No data')).toHaveLength(2)
  })

  it('says not enough data instead of showing 0', async () => {
    renderCards({
      efficiency: { ...performance.efficiency, score: null },
    })
    expect(await screen.findByText('Not enough data yet.')).toBeTruthy()
    expect(screen.queryByText('0 / 100')).toBeNull()
  })

  it('hides the tip for an executive', async () => {
    renderCards({ isExecutive: true })
    await screen.findByText('70 / 100')
    expect(screen.queryByRole('button', { name: 'Get a tip' })).toBeNull()
  })

  it('offers a new tip only when the saved one is out of date', async () => {
    const first = renderCards({
      efficiencyTip: { tip: 'Keep going', current: true },
    })
    expect(await screen.findByText(/Keep going/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /tip/ })).toBeNull()
    first.unmount()

    renderCards({ efficiencyTip: { tip: 'Keep going', current: false } })
    expect(
      await screen.findByRole('button', { name: 'Get a new tip' }),
    ).toBeTruthy()
  })

  it('Cancel closes a goal or plan form without submitting it', async () => {
    renderCards()
    fireEvent.click(await screen.findByRole('button', { name: 'Add goal' }))
    fireEvent.change(screen.getByLabelText(/^Goal/), {
      target: { value: 'Half typed' },
    })
    fireEvent.change(screen.getByLabelText(/^Due date/), {
      target: { value: '2099-01-01' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull(),
    )
    expect(mocks.addGoal).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Add item' }))
    fireEvent.change(screen.getByLabelText(/^Weak area/), {
      target: { value: 'Half typed' },
    })
    fireEvent.change(screen.getByLabelText('Action'), {
      target: { value: 'Half typed' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull(),
    )
    expect(mocks.addDevelopmentItem).not.toHaveBeenCalled()
  })

  it('approves with the version that was read', async () => {
    mocks.approveGoal.mockResolvedValue({
      ...performance.goals[0],
      status: 'approved',
      approvedByName: 'Mo',
    })
    renderCards()
    fireEvent.click(await screen.findByRole('button', { name: 'Approve' }))
    await waitFor(() =>
      expect(mocks.approveGoal).toHaveBeenCalledWith('/base', 'g-1', 3),
    )
    expect(await screen.findByText(/Approved by Mo/)).toBeTruthy()
  })

  it('reloads and says why when someone else changed the goal', async () => {
    mocks.approveGoal.mockRejectedValue({
      response: {
        status: 409,
        data: { error: { message: 'Someone changed this goal' } },
      },
    })
    renderCards()
    fireEvent.click(await screen.findByRole('button', { name: 'Approve' }))
    await waitFor(() =>
      expect(mocks.notify).toHaveBeenCalledWith(
        'error',
        'Someone changed this goal',
      ),
    )
    await waitFor(() =>
      expect(mocks.fetchPerformance.mock.calls.length).toBeGreaterThan(1),
    )
  })

  it('re-fetches after a network failure in case the AI saved anyway', async () => {
    mocks.suggestGoals.mockRejectedValue(new Error('Network Error'))
    renderCards({
      jobDescription: {
        body: 'Leads design work.',
        version: 1,
        updatedByName: 'H',
        updatedAt: '',
      },
    })
    fireEvent.click(
      await screen.findByRole('button', { name: 'Suggest goals' }),
    )
    await waitFor(() =>
      expect(mocks.fetchPerformance.mock.calls.length).toBeGreaterThan(1),
    )
    expect(mocks.notify).toHaveBeenCalledWith(
      'error',
      'Could not suggest goals. Please try again.',
    )
  })

  it('does not re-fetch on a plain refusal, which would log another read', async () => {
    mocks.approveGoal.mockRejectedValue({ response: { status: 400 } })
    renderCards()
    fireEvent.click(await screen.findByRole('button', { name: 'Approve' }))
    await waitFor(() => expect(mocks.notify).toHaveBeenCalled())
    expect(mocks.fetchPerformance).toHaveBeenCalledTimes(1)
  })

  it('merges suggested drafts without duplicating ones on screen', async () => {
    mocks.suggestGoals.mockResolvedValue([performance.goals[0]])
    renderCards({
      jobDescription: {
        body: 'Leads design work.',
        version: 1,
        updatedByName: 'H',
        updatedAt: '',
      },
    })
    fireEvent.click(
      await screen.findByRole('button', { name: 'Suggest goals' }),
    )
    await waitFor(() => expect(mocks.suggestGoals).toHaveBeenCalled())
    await waitFor(() =>
      expect(screen.getAllByText('Ship the redesign')).toHaveLength(1),
    )
  })

  it('shows report text as plain text, never as markup', async () => {
    const { container } = renderCards()
    await screen.findByText(/Shipped <b>page<\/b>/)
    expect(container.querySelector('b')).toBeNull()
  })

  it('sends both versions with a manager note', async () => {
    mocks.saveReportNote.mockResolvedValue({
      ...performance.reports.items[0],
      managerNote: 'Nice',
      managerNoteByName: 'Mo',
      noteVersion: 1,
    })
    renderCards()
    fireEvent.change(await screen.findByLabelText('Your note'), {
      target: { value: ' Nice ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }))
    await waitFor(() =>
      expect(mocks.saveReportNote).toHaveBeenCalledWith(
        '/base',
        'r-1',
        'Nice',
        2,
        0,
      ),
    )
    expect(await screen.findByText('Note from Mo:')).toBeTruthy()
  })

  it('accepts a proposal by moving it to open', async () => {
    mocks.editDevelopmentItem.mockResolvedValue({
      ...performance.development[0],
      status: 'open',
    })
    renderCards()
    fireEvent.click(await screen.findByRole('button', { name: 'Accept' }))
    await waitFor(() =>
      expect(mocks.editDevelopmentItem).toHaveBeenCalledWith(
        '/base',
        performance.development[0],
        'open',
      ),
    )
    expect(await screen.findAllByText('Open')).toHaveLength(2)
  })

  it('offers the AI tip as a suggested recommendation and saves a private report', async () => {
    mocks.saveManagerReport.mockResolvedValue({
      id: 'e-1',
      quarter: '2027-Q1',
      snapshot: (await mocks.fetchManagerReport()).snapshot,
      recommendations: [{ text: 'Block time for deep work', suggested: true }],
      status: 'private',
      reviewedByName: 'Mo',
      reviewedAt: '2027-04-02T09:00:00.000Z',
      sharedAt: null,
      reply: null,
      replyAt: null,
      version: 1,
    })
    renderCards()
    expect(
      await screen.findByText('Efficiency report, this person'),
    ).toBeTruthy()
    expect(screen.getByText('Suggested')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Keep it private' }))
    await waitFor(() =>
      expect(mocks.saveManagerReport).toHaveBeenCalledWith('/base', {
        recommendations: [
          { text: 'Block time for deep work', suggested: true },
        ],
        share: false,
        version: null,
      }),
    )
  })

  it('shares the report with the person when the manager chooses to', async () => {
    mocks.saveManagerReport.mockResolvedValue({
      id: 'e-1',
      quarter: '2027-Q1',
      snapshot: (await mocks.fetchManagerReport()).snapshot,
      recommendations: [],
      status: 'shared',
      reviewedByName: 'Mo',
      reviewedAt: '2027-04-02T09:00:00.000Z',
      sharedAt: '2027-04-02T09:00:00.000Z',
      reply: null,
      replyAt: null,
      version: 1,
    })
    renderCards()
    fireEvent.click(
      await screen.findByRole('button', { name: 'Share with this person' }),
    )
    await waitFor(() =>
      expect(mocks.saveManagerReport).toHaveBeenCalledWith(
        '/base',
        expect.objectContaining({ share: true }),
      ),
    )
  })

  it('lets the manager agree a skill the employee added', async () => {
    mocks.agreeDevelopmentItem.mockResolvedValue({
      ...performance.development[1],
      waitingForManager: false,
      agreedByName: 'Mo',
      agreedAt: '2027-01-12T09:00:00.000Z',
    })
    renderCards()
    fireEvent.click(await screen.findByRole('button', { name: 'Agree' }))
    await waitFor(() =>
      expect(mocks.agreeDevelopmentItem).toHaveBeenCalledWith('/base', 'd-2'),
    )
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Agree' })).toBeNull(),
    )
  })

  it('shows monthly feedback as a trend with no form, as it is written on its own screen', async () => {
    renderCards({
      feedback: [
        {
          id: 'f-1',
          month: '2026-10',
          rating: 2,
          notes: 'Old',
          byName: 'Mo',
          version: 2,
          updatedAt: '',
        },
      ],
    })
    expect(await screen.findByText('Monthly feedback')).toBeTruthy()
    expect(screen.queryByText('No ratings yet.')).toBeNull()
    expect(screen.queryByLabelText('Rating from 1 to 5')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Save feedback' })).toBeNull()
  })

  it('makes everything read-only for someone who has left', async () => {
    renderCards({}, { readOnly: true, hr: true })
    await screen.findByText('Ship the redesign')
    for (const name of [
      'Approve',
      'Suggest goals',
      'Add goal',
      'Save note',
      'Accept',
      'Write with AI',
      'Save feedback',
      'Get a tip',
    ]) {
      expect(screen.queryByRole('button', { name })).toBeNull()
    }
  })

  it('gives a manager no way to edit the job description', async () => {
    renderCards()
    await screen.findByText('No job description yet.')
    expect(screen.queryByRole('button', { name: 'Write with AI' })).toBeNull()
  })

  it('lets HR draft with AI and saves nothing until Save', async () => {
    mocks.writeJobDescription.mockResolvedValue({ body: 'Leads design' })
    mocks.saveJobDescription.mockResolvedValue({
      body: 'Leads design',
      version: 1,
      updatedByName: 'H',
      updatedAt: '',
    })
    renderCards({}, { hr: true })
    fireEvent.click(
      await screen.findByRole('button', { name: 'Write with AI' }),
    )
    expect(await screen.findByText('Leads design')).toBeTruthy()
    expect(screen.getByText('Written by AI')).toBeTruthy()
    expect(mocks.saveJobDescription).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() =>
      expect(mocks.saveJobDescription).toHaveBeenCalledWith(
        'o',
        's-1',
        'Leads design',
        null,
      ),
    )
  })

  it('lets a manager approve every goal they read with one button', async () => {
    const second = {
      ...performance.goals[0]!,
      id: 'g-2',
      title: 'Run user tests',
      version: 1,
    }
    const approved = (goal: (typeof performance.goals)[number]) => ({
      ...goal,
      status: 'approved' as const,
      approvedAt: 'now',
      approvedByName: 'Mo',
    })
    mocks.approveGoals.mockResolvedValue([
      approved(performance.goals[0]!),
      approved(second),
    ])
    mocks.fetchPerformance.mockResolvedValue({
      ...performance,
      goals: [performance.goals[0]!, second],
    })
    render(
      <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
        <MemoryRouter>
          <PerformanceCards base="/base" readOnly={false} showTasks />
        </MemoryRouter>
      </SWRConfig>,
    )
    fireEvent.click(
      await screen.findByRole('button', { name: 'Approve both goals' }),
    )
    await waitFor(() =>
      expect(mocks.approveGoals).toHaveBeenCalledWith('/base', [
        { id: 'g-1', version: 3 },
        { id: 'g-2', version: 1 },
      ]),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Approve both goals' }),
      ).toBeNull(),
    )
  })

  it('keeps Suggest goals off until there is a job description, and says why', async () => {
    renderCards({ goals: [] })
    expect(
      await screen.findByText(
        'Write the job description first, then we can suggest goals.',
      ),
    ).toBeTruthy()
    expect(
      screen
        .getByRole('button', { name: 'Suggest goals' })
        .hasAttribute('disabled'),
    ).toBe(true)
  })

  it('shows the writing state while suggesting, then the failure with Try again', async () => {
    mocks.suggestGoals.mockRejectedValue({ response: { status: 502 } })
    renderCards({
      jobDescription: {
        body: 'Leads design work.',
        version: 1,
        updatedByName: 'H',
        updatedAt: '',
      },
    })
    fireEvent.click(
      await screen.findByRole('button', { name: 'Suggest goals' }),
    )
    expect(await screen.findByText('We could not suggest goals')).toBeTruthy()
    expect(
      screen.getByText(
        'Try again, or add goals yourself. Your job description is saved.',
      ),
    ).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(mocks.suggestGoals).toHaveBeenCalledTimes(2))
  })

  it('offers Write with AI and Write it myself when there is no job description', async () => {
    renderCards({}, { hr: true })
    expect(
      await screen.findByText(
        'What this person is hired to do. We use it to suggest goals.',
      ),
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Write with AI' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Write it myself' }))
    expect(await screen.findByLabelText('Job description')).toBeTruthy()
  })

  it('lists every week, with missed ones as Not yet and the note flag on sent ones', async () => {
    renderCards({
      weeks: [
        {
          weekStart: '2026-11-02',
          state: 'submitted',
          report: {
            ...performance.reports.items[0]!,
            managerNote: 'Good week',
            managerNoteByName: 'Tunde',
          },
        },
        { weekStart: '2026-10-26', state: 'not_yet', report: null },
      ],
    })
    expect(await screen.findByText('Week of 2 Nov 2026')).toBeTruthy()
    expect(screen.getByText('Submitted')).toBeTruthy()
    expect(screen.getByText('Tunde added a note')).toBeTruthy()
    expect(screen.getByText('Not yet')).toBeTruthy()
    expect(screen.getByText('Not sent')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    expect(screen.getByLabelText('Your note')).toBeTruthy()
  })

  describe('completion requests', () => {
    const approvedGoal = {
      ...performance.goals[0]!,
      status: 'approved' as const,
      approvedAt: 'now',
    }
    const waiting = {
      id: 'r-1',
      itemType: 'goal' as const,
      itemId: 'g-1',
      itemTitle: 'Ship the redesign',
      summary: 'I shipped it.',
      links: ['https://example.com/report'],
      files: [
        { id: 'f-1', name: 'proof.pdf', mimeType: 'application/pdf', size: 10 },
      ],
      status: 'pending' as const,
      reviewNote: null,
      reviewedByName: null,
      reviewedAt: null,
      createdAt: '2026-11-01T00:00:00.000Z',
    }

    it('lets a read-only assigned HR review, with nothing else to edit', async () => {
      renderCards(
        { goals: [approvedGoal], completionRequests: [waiting] },
        { readOnly: true, canReview: true },
      )

      expect(await screen.findByText('Completion requests')).toBeTruthy()
      expect(screen.getByText('I shipped it.')).toBeTruthy()
      const link = screen.getByRole('link', {
        name: 'https://example.com/report',
      })
      expect(link.getAttribute('rel')).toBe('noopener noreferrer nofollow')
      expect(screen.queryByRole('button', { name: 'Add goal' })).toBeNull()
      expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull()
    })

    it('sends the goal version with an approval and shows the result', async () => {
      mocks.approveCompletion.mockResolvedValue({
        goal: {
          ...approvedGoal,
          progress: 100,
          completedAt: 'now',
          completedByName: 'Hana',
        },
        task: null,
        request: { ...waiting, status: 'approved' },
      })
      renderCards(
        { goals: [approvedGoal], completionRequests: [waiting] },
        { readOnly: true, canReview: true },
      )

      const list = await screen.findByText('Completion requests')
      expect(list).toBeTruthy()
      fireEvent.click(
        screen.getAllByRole('button', { name: 'Mark complete' })[0]!,
      )

      await waitFor(() =>
        expect(mocks.approveCompletion).toHaveBeenCalledWith('/base', 'r-1', {
          version: 3,
          note: null,
        }),
      )
      expect(await screen.findByText('Complete')).toBeTruthy()
      await waitFor(() =>
        expect(screen.queryByText('Completion requests')).toBeNull(),
      )
    })

    it('needs a note before sending work back', async () => {
      renderCards(
        { goals: [approvedGoal], completionRequests: [waiting] },
        { readOnly: true, canReview: true },
      )

      fireEvent.click(await screen.findByRole('button', { name: 'Send back' }))

      expect(
        await screen.findByText('Add a note saying what they need to change'),
      ).toBeTruthy()
      expect(mocks.returnCompletion).not.toHaveBeenCalled()
    })

    it('hides review actions when reviewing is not allowed', async () => {
      renderCards(
        { goals: [approvedGoal], completionRequests: [waiting] },
        { readOnly: true, canReview: false },
      )

      expect(await screen.findByText('Goals')).toBeTruthy()
      expect(screen.queryByText('Completion requests')).toBeNull()
      expect(screen.queryByRole('button', { name: 'Mark complete' })).toBeNull()
    })

    it('offers to reopen a completed goal', async () => {
      mocks.reopenGoal.mockResolvedValue({
        goal: { ...approvedGoal, progress: 40 },
        task: null,
        request: null,
      })
      renderCards(
        {
          goals: [
            {
              ...approvedGoal,
              progress: 100,
              completedAt: 'now',
              completedByName: 'Hana',
            },
          ],
        },
        { readOnly: true, canReview: true },
      )

      expect(await screen.findByText(/Marked complete by Hana/)).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: 'Reopen' }))

      await waitFor(() =>
        expect(mocks.reopenGoal).toHaveBeenCalledWith('/base', 'g-1'),
      )
    })
  })
})
