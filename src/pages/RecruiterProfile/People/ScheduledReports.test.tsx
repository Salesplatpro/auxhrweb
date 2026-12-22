import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ScheduledReportsView } from '@/features/people/scheduledReportTypes'

import { ScheduledReports } from './ScheduledReports'

const mocks = vi.hoisted(() => ({
  fetchScheduledReports: vi.fn(),
  searchRecipients: vi.fn(),
  createSchedule: vi.fn(),
  setScheduleStatus: vi.fn(),
  removeSchedule: vi.fn(),
}))

vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock(
  '@/features/people/services/scheduledReportService',
  async (original) => ({
    ...(await original<object>()),
    fetchScheduledReports: mocks.fetchScheduledReports,
    searchRecipients: mocks.searchRecipients,
    createSchedule: mocks.createSchedule,
    setScheduleStatus: mocks.setScheduleStatus,
    removeSchedule: mocks.removeSchedule,
  }),
)

const view: ScheduledReportsView = {
  schedules: [
    {
      id: 'r-1',
      kind: 'weekly_status',
      label: 'Weekly report status by department',
      department: null,
      frequency: 'weekly',
      weekday: 1,
      monthDay: null,
      hour: 8,
      format: 'pdf_email',
      status: 'on',
      recipients: [{ staffId: 's-1', name: 'Ada Exec' }],
      lastSentAt: null,
      nextAt: '2026-12-28T07:00:00.000Z',
    },
  ],
  kinds: [
    { key: 'weekly_status', label: 'Weekly report status by department' },
    { key: 'goal_progress', label: 'Goal progress' },
  ],
  departments: [{ id: 'd-1', name: 'Sales' }],
  limits: { schedules: 50, recipients: 50 },
}

const renderPage = () =>
  render(
    <MemoryRouter>
      <SWRConfig value={{ provider: () => new Map() }}>
        <ScheduledReports />
      </SWRConfig>
    </MemoryRouter>,
  )

describe('ScheduledReports', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.fetchScheduledReports.mockResolvedValue(view)
    mocks.searchRecipients.mockResolvedValue([
      { staffId: 's-2', fullName: 'Bola Boss', jobTitle: 'COO' },
    ])
    mocks.createSchedule.mockResolvedValue({ id: 'r-2' })
    mocks.setScheduleStatus.mockResolvedValue({})
    mocks.removeSchedule.mockResolvedValue({})
  })

  it('lists each report with when it goes, who gets it and its format', async () => {
    renderPage()
    await screen.findByText('Weekly report status by department')
    expect(screen.getByText('Mondays at 8:00 am')).toBeTruthy()
    expect(screen.getByText('Ada Exec')).toBeTruthy()
    expect(screen.getByText('PDF and email')).toBeTruthy()
    expect(screen.getByText(/counts and averages only/i)).toBeTruthy()
  })

  it('pauses a report', async () => {
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Pause' }))
    await waitFor(() =>
      expect(mocks.setScheduleStatus).toHaveBeenCalledWith(
        'o-1',
        'r-1',
        'paused',
      ),
    )
  })

  it('schedules a report for a leader found by search', async () => {
    renderPage()
    fireEvent.click(
      await screen.findByRole('button', { name: 'New scheduled report' }),
    )
    fireEvent.change(await screen.findByLabelText('Goes to'), {
      target: { value: 'Bola' },
    })
    fireEvent.click(await screen.findByRole('button', { name: 'Add' }))
    fireEvent.click(screen.getByRole('button', { name: 'Schedule report' }))
    await waitFor(() =>
      expect(mocks.createSchedule).toHaveBeenCalledWith(
        'o-1',
        expect.objectContaining({
          kind: 'weekly_status',
          departmentId: null,
          frequency: 'weekly',
          weekday: 1,
          hour: 8,
          recipientStaffIds: ['s-2'],
        }),
      ),
    )
  })

  it('cannot schedule a report with nobody to send it to', async () => {
    renderPage()
    fireEvent.click(
      await screen.findByRole('button', { name: 'New scheduled report' }),
    )
    const confirm = await screen.findByRole('button', {
      name: 'Schedule report',
    })
    expect((confirm as HTMLButtonElement).disabled).toBe(true)
  })

  it('removes a report after asking', async () => {
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Remove' }))
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Remove',
      }),
    )
    await waitFor(() =>
      expect(mocks.removeSchedule).toHaveBeenCalledWith('o-1', 'r-1'),
    )
  })
})
