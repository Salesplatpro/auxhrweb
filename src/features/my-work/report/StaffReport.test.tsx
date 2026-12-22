import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import React from 'react'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  ReportForm,
  StaffReport as StaffReportData,
} from '@/features/people/reportTypes'

import { StaffReport } from './StaffReport'

const mocks = vi.hoisted(() => ({
  fetchReportForm: vi.fn(),
  saveReportDraft: vi.fn(),
  sendStaffReport: vi.fn(),
  markNoReport: vi.fn(),
  clearNoReport: vi.fn(),
  fetchWhatsappConsent: vi.fn(),
  saveWhatsappConsent: vi.fn(),
  requestMyAdvice: vi.fn(),
  answerMyAdvice: vi.fn(),
  fetchMyPerformance: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('@/features/people/services/reportService', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchReportForm: mocks.fetchReportForm,
  saveReportDraft: mocks.saveReportDraft,
  sendStaffReport: mocks.sendStaffReport,
  markNoReport: mocks.markNoReport,
  clearNoReport: mocks.clearNoReport,
  fetchWhatsappConsent: mocks.fetchWhatsappConsent,
  saveWhatsappConsent: mocks.saveWhatsappConsent,
}))

vi.mock('@/features/people/services/peopleService', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  requestMyAdvice: mocks.requestMyAdvice,
  answerMyAdvice: mocks.answerMyAdvice,
  fetchMyPerformance: mocks.fetchMyPerformance,
}))

vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const WEEK = '2026-11-23'

const form: ReportForm = {
  weekStart: WEEK,
  weekEnd: '2026-11-29',
  dueAt: '2026-11-27T16:00:00.000Z',
  status: 'not_started',
  recipientName: 'Amaka Obi',
  questions: [],
  goals: [
    {
      goalId: 'g-1',
      keyResultId: 'k-1',
      goalTitle: 'Publish the hand-off checklist',
      title: 'Checklist done',
      unit: '%',
      lastWeek: 55,
      current: 55,
      editable: true,
      updatedThisWeek: false,
    },
  ],
  pendingGoals: [
    { goalId: 'g-2', title: 'Run 4 critiques', status: 'submitted' },
  ],
  draft: null,
  report: null,
  absence: null,
  noReport: { allowed: true, reasons: ['annual_leave', 'other'] },
  adviceOffered: true,
  canEdit: true,
}

const sent: StaffReportData = {
  id: 'r-1',
  weekStart: WEEK,
  did: 'Finished the checklist',
  blocked: '',
  nextWeek: '',
  textVersion: 1,
  submittedAt: '2026-11-27T15:12:00.000Z',
  managerNote: null,
  managerNoteByName: null,
  managerNoteAt: null,
  noteVersion: 0,
  advice: null,
  adviceItems: null,
  adviceAt: null,
  workload: 'about_right',
  answers: { questions: [], goals: [] },
  recipientName: 'Amaka Obi',
  isLate: false,
}

const renderPage = (overrides: Partial<ReportForm> = {}) => {
  mocks.fetchReportForm.mockResolvedValue({ ...form, ...overrides })
  mocks.fetchWhatsappConsent.mockResolvedValue({
    answered: true,
    agreed: false,
    phone: null,
    available: false,
  })
  mocks.fetchMyPerformance.mockResolvedValue(null)
  return render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <StaffReport staffId="s-1" onOpenGoals={vi.fn()} />
    </SWRConfig>,
  )
}

const fillAndChooseWorkload = async (text = 'Finished the checklist') => {
  fireEvent.change(
    await screen.findByLabelText('What did you finish this week?'),
    {
      target: { value: text },
    },
  )
  const workload = screen.getByRole('group', { name: 'How was your workload?' })
  fireEvent.click(within(workload).getByRole('button', { name: 'About right' }))
}

describe('StaffReport', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows who it goes to, the goal numbers and a reminder for a goal not updated', async () => {
    renderPage()
    expect(
      await screen.findByText(/Your report goes to Amaka Obi/),
    ).toBeTruthy()
    expect(screen.getByText('Last week 55%')).toBeTruthy()
    expect(screen.getByText('Not approved yet')).toBeTruthy()
    expect(
      screen.getByText(/Checklist done has no update this week/),
    ).toBeTruthy()
  })

  it("sends to the server's week with the new goal number, then shows it was sent", async () => {
    mocks.sendStaffReport.mockResolvedValue(sent)
    renderPage()
    await fillAndChooseWorkload()
    fireEvent.change(screen.getByLabelText('This week on Checklist done'), {
      target: { value: '60' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send report' }))
    await waitFor(() =>
      expect(mocks.sendStaffReport).toHaveBeenCalledWith(
        's-1',
        WEEK,
        expect.objectContaining({
          did: 'Finished the checklist',
          workload: 'about_right',
          goals: [{ goalId: 'g-1', keyResultId: 'k-1', value: 60 }],
        }),
      ),
    )
  })

  it('keeps Send report off until the first question and workload are answered', async () => {
    renderPage()
    const button = await screen.findByRole('button', { name: 'Send report' })
    expect((button as HTMLButtonElement).disabled).toBe(true)
    await fillAndChooseWorkload()
    expect((button as HTMLButtonElement).disabled).toBe(false)
  })

  it('keeps what was typed and explains when sending fails', async () => {
    mocks.sendStaffReport.mockRejectedValue({
      response: {
        status: 409,
        data: { error: { message: 'Reports for this week are closed' } },
      },
    })
    renderPage()
    await fillAndChooseWorkload('My long report')
    fireEvent.click(screen.getByRole('button', { name: 'Send report' }))
    expect(await screen.findByText('Your report was not sent')).toBeTruthy()
    expect(
      (
        screen.getByLabelText(
          'What did you finish this week?',
        ) as HTMLTextAreaElement
      ).value,
    ).toBe('My long report')
  })

  it('saves a draft', async () => {
    mocks.saveReportDraft.mockResolvedValue({
      savedAt: new Date().toISOString(),
    })
    renderPage()
    await fillAndChooseWorkload()
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }))
    await waitFor(() =>
      expect(mocks.saveReportDraft).toHaveBeenCalledWith(
        's-1',
        WEEK,
        expect.objectContaining({ did: 'Finished the checklist' }),
      ),
    )
    expect(await screen.findByText(/Draft saved/)).toBeTruthy()
  })

  it('marks the week as no report, and asks for a note with Other', async () => {
    mocks.markNoReport.mockResolvedValue({})
    renderPage()
    const reason = await screen.findByRole('group', { name: 'Reason' })
    fireEvent.click(
      within(reason).getByRole('button', { name: 'Other, with a note' }),
    )
    const mark = screen.getByRole('button', { name: 'Mark as no report' })
    expect((mark as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(
      within(reason).getByRole('button', { name: 'Annual leave' }),
    )
    fireEvent.click(mark)
    await waitFor(() =>
      expect(mocks.markNoReport).toHaveBeenCalledWith('s-1', WEEK, {
        reason: 'annual_leave',
        note: null,
      }),
    )
  })

  it('shows a sent report as final, with advice to ask for', async () => {
    mocks.requestMyAdvice.mockResolvedValue(sent)
    renderPage({ status: 'sent', report: sent, canEdit: false })
    expect(await screen.findByText('Report sent')).toBeTruthy()
    expect(
      screen.getByText('You can read it again, but you cannot change it.'),
    ).toBeTruthy()
    expect(screen.queryByLabelText('What did you finish this week?')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Get advice' }))
    await waitFor(() =>
      expect(mocks.requestMyAdvice).toHaveBeenCalledWith('s-1', 'r-1'),
    )
  })

  it('hides advice when it is not offered for the level', async () => {
    renderPage({
      status: 'sent',
      report: sent,
      canEdit: false,
      adviceOffered: false,
    })
    await screen.findByText('Report sent')
    expect(screen.queryByRole('button', { name: 'Get advice' })).toBeNull()
  })

  it('shows saved tips with the AI warning', async () => {
    renderPage({
      status: 'sent',
      report: {
        ...sent,
        advice: ['Tip one', 'Tip two', 'Tip three'],
        adviceItems: ['Tip one', 'Tip two', 'Tip three'].map((tip, index) => ({
          index,
          tip,
          source:
            index === 0
              ? 'From your report and goal 1: Launch'
              : 'From your report',
          helpful: false,
        })),
      },
      canEdit: false,
    })
    expect(await screen.findByText('Tip one')).toBeTruthy()
    expect(screen.getByText('From your report and goal 1: Launch')).toBeTruthy()
    expect(
      screen.getByText('AI can be wrong. Use what helps you.'),
    ).toBeTruthy()
  })

  it('saves a dismissed tip and reloads', async () => {
    mocks.answerMyAdvice.mockResolvedValue({ advice: [], adviceItems: [] })
    renderPage({
      status: 'sent',
      report: {
        ...sent,
        advice: ['Tip one'],
        adviceItems: [
          {
            index: 0,
            tip: 'Tip one',
            source: 'From your report',
            helpful: false,
          },
        ],
      },
      canEdit: false,
    })
    await screen.findByText('Tip one')
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    await waitFor(() =>
      expect(mocks.answerMyAdvice).toHaveBeenCalledWith(
        's-1',
        'r-1',
        0,
        'dismissed',
      ),
    )
  })

  it('explains that advice failed, keeping the report sent', async () => {
    mocks.requestMyAdvice.mockRejectedValue({ response: { status: 502 } })
    renderPage({ status: 'sent', report: sent, canEdit: false })
    fireEvent.click(await screen.findByRole('button', { name: 'Get advice' }))
    expect(
      await screen.findByText(
        'We could not get advice. Your report was sent. Try again.',
      ),
    ).toBeTruthy()
  })

  it("shows the manager's comment on the staff member's copy", async () => {
    renderPage({
      status: 'sent',
      report: {
        ...sent,
        managerNote: 'Good progress',
        managerNoteByName: 'Amaka Obi',
        managerNoteAt: '2026-11-28T08:10:00.000Z',
      },
      canEdit: false,
    })
    expect(await screen.findByText('Comment from Amaka Obi')).toBeTruthy()
    expect(screen.getByText('Good progress')).toBeTruthy()
  })
})
