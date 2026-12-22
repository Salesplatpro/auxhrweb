import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import React from 'react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ReportStatusPage, StatusRow } from '@/features/people/reportTypes'

import { ReportStatus } from './ReportStatus'

const mocks = vi.hoisted(() => ({
  useReportStatus: vi.fn(),
  useWhatsapp: vi.fn(),
  exportReportStatus: vi.fn(),
  countRemindable: vi.fn(),
  remindPeople: vi.fn(),
  exportRowsToCsv: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('@/features/people/hooks/useReports', () => ({
  useReportStatus: mocks.useReportStatus,
  useWhatsapp: mocks.useWhatsapp,
}))
vi.mock('@/features/people/hooks/usePeopleAccess', () => ({
  usePeopleAccess: () => ({ organizationId: 'o-1' }),
}))
vi.mock('@/features/organizations/hooks/useCompanyDetails', () => ({
  useDepartmentList: () => ({
    departments: [{ id: 'd-1', name: 'Operations' }],
  }),
}))
vi.mock('@/features/people/hooks/useStaffData', () => ({
  useStaffOptions: () => ({
    options: [{ id: 's-9', fullName: 'Amaka Obi', jobTitle: 'Lead' }],
  }),
}))
vi.mock('@/features/people/services/reportService', () => ({
  exportReportStatus: mocks.exportReportStatus,
  countRemindable: mocks.countRemindable,
  remindPeople: mocks.remindPeople,
}))
vi.mock('@/utils/exportRowsToCsv', () => ({
  exportRowsToCsv: mocks.exportRowsToCsv,
}))
vi.mock('@/utils/toastNotifications', () => ({ notify: mocks.notify }))

const row = (extra: Partial<StatusRow>): StatusRow => ({
  staffId: 's-1',
  fullName: 'Ifeoma Nnadi',
  jobTitle: 'Product Designer',
  departmentName: 'Design',
  managerName: 'Amaka Obi',
  status: 'sent',
  submittedAt: '2026-11-27T15:12:00.000Z',
  savedAt: null,
  workload: 'about_right',
  goalProgress: 55,
  noReportReason: null,
  ...extra,
})

const page: ReportStatusPage = {
  weekStart: '2026-11-23',
  weekEnd: '2026-11-29',
  dueAt: '2026-11-27T16:00:00.000Z',
  counts: {
    all: 15,
    sent: 9,
    saved: 3,
    late: 2,
    notStarted: 1,
    noReport: 0,
    heavy: 2,
  },
  lateNames: ['Funke Ade', 'Kunle Afolabi'],
  notStartedNames: ['Hauwa Sani'],
  lateDepartments: ['Operations'],
  notStartedDepartments: ['Operations'],
  rows: [
    row({}),
    row({
      staffId: 's-2',
      fullName: 'Hauwa Sani',
      status: 'not_started',
      submittedAt: null,
      workload: null,
    }),
    row({
      staffId: 's-3',
      fullName: 'Ngozi Okoro',
      status: 'saved',
      submittedAt: null,
      savedAt: '2026-11-28T08:10:00.000Z',
    }),
  ],
  page: 1,
  pageSize: 15,
  total: 3,
}

const Where = () => {
  const location = useLocation()
  return <p>At {location.pathname + location.search}</p>
}

const show = (path = '/status') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/status" element={<ReportStatus />} />
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  mocks.useReportStatus.mockReturnValue({
    status: page,
    isLoading: false,
    hasError: false,
    mutate: vi.fn(),
  })
  mocks.useWhatsapp.mockReturnValue({ whatsapp: { connected: false } })
})

describe('ReportStatus', () => {
  it('shows the week, the counts with names and every row', () => {
    show()
    expect(
      screen.getByText('Week of 23 to 29 Nov 2026, 15 people'),
    ).toBeTruthy()
    expect(screen.getByText('9 of 15')).toBeTruthy()
    expect(screen.getByText('60% of everyone')).toBeTruthy()
    expect(screen.getByText('Funke Ade, Kunle Afolabi')).toBeTruthy()
    expect(screen.getByText('Review with their managers')).toBeTruthy()
    expect(screen.getByText('Not submitted')).toBeTruthy()
    expect(screen.getByText(/Draft saved/)).toBeTruthy()
    expect(
      screen.getByText(/Late means submitted after Friday at 5:00 pm/),
    ).toBeTruthy()
  })

  it('opens already filtered to the department in the link', () => {
    show('/status?departmentId=d-9')
    expect(mocks.useReportStatus).toHaveBeenLastCalledWith(
      'o-1',
      expect.objectContaining({ departmentId: 'd-9' }),
      1,
      15,
    )
  })

  it('filters by a status chip and opens one report', () => {
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Late 2' }))
    expect(mocks.useReportStatus).toHaveBeenLastCalledWith(
      'o-1',
      expect.objectContaining({ status: 'late' }),
      1,
      15,
    )
    fireEvent.click(screen.getByText('Ifeoma Nnadi'))
    expect(
      screen.getByText(
        'At /recruiterDashboard/people/weekly-reports/s-1?week=2026-11-23',
      ),
    ).toBeTruthy()
  })

  it('exports the filtered list as CSV', async () => {
    mocks.exportReportStatus.mockResolvedValue({
      weekStart: '2026-11-23',
      rows: [row({})],
      truncated: false,
    })
    show()
    fireEvent.click(screen.getByRole('button', { name: /Export CSV/ }))
    await waitFor(() => expect(mocks.exportRowsToCsv).toHaveBeenCalled())
    const [headers, rows, file] = mocks.exportRowsToCsv.mock.calls[0]!
    expect(headers[0]).toBe('Person')
    expect(rows[0]).toEqual([
      'Ifeoma Nnadi',
      'Product Designer',
      'Design',
      'Amaka Obi',
      'Sent',
      expect.stringContaining('27 Nov'),
      'About right',
      '55%',
    ])
    expect(file).toBe('weekly-reports-2026-11-23.csv')
  })

  it('counts who will be reminded and queues the reminder by email when WhatsApp is not connected', async () => {
    mocks.countRemindable.mockResolvedValue({
      count: 4,
      saved: 3,
      notStarted: 1,
    })
    mocks.remindPeople.mockResolvedValue({ queued: 4 })
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Remind people' }))
    expect(
      await screen.findByText('4 people will get this reminder.'),
    ).toBeTruthy()
    expect(mocks.countRemindable).toHaveBeenCalledWith('o-1', {
      week: '2026-11-23',
      departmentId: null,
      managerStaffId: null,
      statuses: ['not_started', 'saved'],
    })

    const who = screen.getByRole('group', { name: 'Reports with this status' })
    fireEvent.click(within(who).getByRole('button', { name: 'Not started' }))
    await waitFor(() =>
      expect(mocks.countRemindable).toHaveBeenLastCalledWith(
        'o-1',
        expect.objectContaining({ statuses: ['not_started'] }),
      ),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Send to 4 people' }))
    await waitFor(() =>
      expect(mocks.remindPeople).toHaveBeenCalledWith(
        'o-1',
        expect.objectContaining({
          statuses: ['not_started'],
          whatsapp: false,
          message: expect.stringContaining('Your weekly report was due on'),
        }),
      ),
    )
    expect(mocks.notify).toHaveBeenCalledWith(
      'success',
      'Reminder queued for 4 people.',
    )
  })

  it('offers a retry when the list fails to load', () => {
    mocks.useReportStatus.mockReturnValue({
      status: null,
      isLoading: false,
      hasError: true,
      mutate: vi.fn(),
    })
    show()
    expect(screen.getByText('We could not load report status')).toBeTruthy()
  })
})
